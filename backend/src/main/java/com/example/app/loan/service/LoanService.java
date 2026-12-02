package com.example.app.loan.service;

import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.common.exception.AppException;
import com.example.app.config.LibraryProperties;
import com.example.app.copy.entity.BookCopy;
import com.example.app.copy.repository.BookCopyRepository;
import com.example.app.fine.entity.Fine;
import com.example.app.fine.repository.FineRepository;
import com.example.app.loan.dto.LoanDtos;
import com.example.app.loan.entity.Loan;
import com.example.app.loan.entity.LoanItem;
import com.example.app.loan.repository.LoanItemRepository;
import com.example.app.loan.repository.LoanRepository;
import com.example.app.member.entity.LibraryMember;
import com.example.app.member.repository.LibraryMemberRepository;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
@RequiredArgsConstructor
public class LoanService {

    private final LoanRepository loanRepository;
    private final LoanItemRepository loanItemRepository;
    private final LibraryMemberRepository memberRepository;
    private final BookCopyRepository bookCopyRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;
    private final FineRepository fineRepository;
    private final LibraryProperties libraryProperties;

    // -------------------------------------------------------------------------
    // QUERIES
    // -------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public Page<LoanDtos.LoanSummary> getAll(String status, Long memberId, Pageable pageable) {
        Page<Loan> page;
        if (memberId != null && status != null && !status.isBlank()) {
            page = loanRepository.findByMemberIdAndStatus(memberId, status, pageable);
        } else if (memberId != null) {
            page = loanRepository.findByMemberId(memberId, pageable);
        } else if (status != null && !status.isBlank()) {
            page = loanRepository.findByStatus(status, pageable);
        } else {
            page = loanRepository.findAllWithSummary(pageable);
        }
        return page.map(this::toSummary);
    }

    @Transactional(readOnly = true)
    public Page<LoanDtos.LoanSummary> getByReader(Long readerId, Pageable pageable) {
        if (!memberRepository.existsById(readerId)) {
            throw new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy độc giả với id: " + readerId);
        }
        return loanRepository.findByMemberId(readerId, pageable).map(this::toSummary);
    }

    @Transactional(readOnly = true)
    public Page<LoanDtos.OverdueLoanSummary> getOverdueLoans(Pageable pageable) {
        LocalDate today = LocalDate.now();
        BigDecimal finePerDay = libraryProperties.getOverdueFinePerDay();
        return loanRepository.findOverdueLoans(today, pageable).map(loan -> {
            long daysOverdue = Math.max(0L, ChronoUnit.DAYS.between(loan.getDueDate(), today));
            int unreturnedCount = (int) loan.getItems().stream()
                    .filter(i -> i.getReturnedAt() == null)
                    .count();
            BigDecimal estimatedFine = finePerDay
                    .multiply(BigDecimal.valueOf(daysOverdue))
                    .multiply(BigDecimal.valueOf(unreturnedCount));
            return new LoanDtos.OverdueLoanSummary(
                    loan.getId(),
                    loan.getLoanCode(),
                    loan.getMember().getId(),
                    loan.getMember().getCardNumber(),
                    loan.getMember().getUser().getFullName(),
                    loan.getMember().getUser().getPhone(),
                    loan.getBorrowDate(),
                    loan.getDueDate(),
                    daysOverdue,
                    unreturnedCount,
                    estimatedFine
            );
        });
    }

    @Transactional(readOnly = true)
    public Page<LoanDtos.LoanSummary> getMyLoans(String userEmail, Pageable pageable) {
        User user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User không tồn tại"));
        LibraryMember member = memberRepository.findByUserId(user.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Bạn chưa có thẻ thư viện"));
        return loanRepository.findByMemberId(member.getId(), pageable).map(this::toSummary);
    }

    @Transactional(readOnly = true)
    public LoanDtos.LoanResponse getById(Long id) {
        return toResponse(findWithDetailsOrThrow(id));
    }

    @Transactional(readOnly = true)
    public LoanDtos.LoanResponse getByCode(String loanCode) {
        Loan loan = loanRepository.findByLoanCode(loanCode)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy phiếu mượn: " + loanCode));
        return toResponse(loan);
    }

    // -------------------------------------------------------------------------
    // COMMANDS
    // -------------------------------------------------------------------------

    @Transactional
    public LoanDtos.LoanResponse createLoan(LoanDtos.CreateLoanRequest req, String librarianEmail) {
        User librarian = userRepository.findByEmailIgnoreCase(librarianEmail)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy thông tin nhân viên"));

        LibraryMember member = memberRepository.findByIdForUpdate(req.memberId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy độc giả với id: " + req.memberId()));

        LocalDate today = LocalDate.now();
        if (!Boolean.TRUE.equals(member.getIsActive())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Thẻ thư viện đang bị khóa");
        }
        if (member.getCardExpiryDate().isBefore(today)) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Thẻ thư viện đã hết hạn vào ngày " + member.getCardExpiryDate());
        }
        if (fineRepository.existsByMemberIdAndPaidFalse(member.getId())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Độc giả đang có tiền phạt chưa thanh toán");
        }

        List<Long> uniqueCopyIds = new ArrayList<>(new LinkedHashSet<>(req.bookCopyIds()));
        if (uniqueCopyIds.size() != req.bookCopyIds().size()) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Danh sách bản sao bị trùng lặp");
        }

        long currentBorrowed = loanItemRepository.countUnreturnedByMemberId(member.getId());
        if (currentBorrowed + uniqueCopyIds.size() > member.getMaxBorrowLimit()) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    String.format("Vượt quá giới hạn mượn (%d/%d cuốn)", currentBorrowed + uniqueCopyIds.size(), member.getMaxBorrowLimit())
            );
        }

        LocalDate dueDate = req.dueDate() != null
                ? req.dueDate()
                : today.plusDays(libraryProperties.getDefaultBorrowDays());
        if (dueDate.isBefore(today)) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Hạn trả sách không được trước ngày mượn");
        }

        Loan loan = Loan.builder()
                .member(member)
                .librarian(librarian)
                .loanCode(generateLoanCode(today))
                .borrowDate(today)
                .dueDate(dueDate)
                .status("active")
                .notes(req.notes())
                .build();

        Map<Long, BookCopy> copiesById = new HashMap<>();
        for (Long copyId : uniqueCopyIds.stream().sorted().toList()) {
            BookCopy copy = bookCopyRepository.findByIdForUpdate(copyId)
                    .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy bản sao với id: " + copyId));
            copiesById.put(copyId, copy);
        }

        Set<Long> affectedBookIds = new HashSet<>();
        for (Long copyId : uniqueCopyIds) {
            BookCopy copy = copiesById.get(copyId);
            if (!Boolean.TRUE.equals(copy.getIsAvailable())
                    || !"AVAILABLE".equals(copy.getStatus())
                    || "damaged".equals(copy.getCondition())
                    || "lost".equals(copy.getCondition())
                    || loanItemRepository.existsByBookCopyIdAndReturnedAtIsNull(copyId)) {
                throw new AppException(HttpStatus.CONFLICT, "Bản sao '" + copy.getBarcode() + "' hiện không sẵn sàng để mượn");
            }

            copy.setStatus("BORROWED");
            copy.setIsAvailable(false);
            bookCopyRepository.save(copy);
            affectedBookIds.add(copy.getBook().getId());

            LoanItem item = LoanItem.builder()
                    .loan(loan)
                    .bookCopy(copy)
                    .build();
            loan.getItems().add(item);
        }

        loan = loanRepository.save(loan);

        for (Long bookId : affectedBookIds) {
            syncBookCopyCounts(bookId);
        }

        member.setTotalBorrowed(member.getTotalBorrowed() + uniqueCopyIds.size());
        memberRepository.save(member);

        return toResponse(findWithDetailsOrThrow(loan.getId()));
    }

    @Transactional
    public LoanDtos.LoanResponse returnLoan(Long loanId, LoanDtos.ReturnLoanRequest req) {
        loanRepository.findByIdForUpdate(loanId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy phiếu mượn với id: " + loanId));
        Loan loan = findWithDetailsOrThrow(loanId);
        if ("COMPLETED".equalsIgnoreCase(loan.getStatus()) || "returned".equalsIgnoreCase(loan.getStatus())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Phiếu mượn này đã được trả đầy đủ trước đó");
        }

        LocalDate today = LocalDate.now();
        Instant now = Instant.now();
        Set<Long> affectedBookIds = new HashSet<>();

        List<LoanDtos.ReturnItemRequest> itemRequests;
        if (req == null || req.items() == null || req.items().isEmpty()) {
            itemRequests = loan.getItems().stream()
                    .filter(item -> item.getReturnedAt() == null)
                    .map(item -> new LoanDtos.ReturnItemRequest(item.getId(), "good", null, null))
                    .toList();
        } else {
            itemRequests = req.items();
        }

        if (itemRequests.isEmpty()) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Không có sách nào cần trả trong phiếu mượn này");
        }
        Set<Long> requestedItemIds = new HashSet<>();
        for (LoanDtos.ReturnItemRequest itemRequest : itemRequests) {
            if (!requestedItemIds.add(itemRequest.loanItemId())) {
                throw new AppException(HttpStatus.BAD_REQUEST, "Danh sách chi tiết mượn bị trùng lặp");
            }
        }

        Map<Long, LoanItem> itemMap = new HashMap<>();
        for (LoanItem item : loan.getItems()) {
            itemMap.put(item.getId(), item);
        }

        Map<Long, LoanItem> lockedItemsById = new HashMap<>();
        for (Long itemId : requestedItemIds.stream().sorted().toList()) {
            LoanItem item = itemMap.get(itemId);
            if (item == null) {
                throw new AppException(HttpStatus.BAD_REQUEST, "Chi tiết mượn id=" + itemId + " không thuộc phiếu mượn này");
            }
            LoanItem lockedItem = loanItemRepository.findByIdForUpdate(itemId)
                    .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy chi tiết mượn id=" + itemId));
            if (lockedItem.getReturnedAt() != null) {
                throw new AppException(HttpStatus.BAD_REQUEST, "Bản sao '" + item.getBookCopy().getBarcode() + "' đã được trả trước đó");
            }
            lockedItemsById.put(itemId, lockedItem);
        }

        Map<Long, BookCopy> lockedCopiesById = new HashMap<>();
        List<Long> copyIds = lockedItemsById.values().stream()
                .map(item -> item.getBookCopy().getId())
                .distinct()
                .sorted()
                .toList();
        for (Long copyId : copyIds) {
            BookCopy copy = bookCopyRepository.findByIdForUpdate(copyId)
                    .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy bản sao với id: " + copyId));
            lockedCopiesById.put(copyId, copy);
        }

        for (LoanDtos.ReturnItemRequest itemReq : itemRequests) {
            LoanItem item = lockedItemsById.get(itemReq.loanItemId());

            String condition = itemReq.conditionOnReturn() != null ? itemReq.conditionOnReturn() : "good";
            item.setReturnedAt(now);
            item.setConditionOnReturn(condition);
            if (itemReq.notes() != null) {
                item.setNotes(itemReq.notes());
            }

            BookCopy copy = lockedCopiesById.get(item.getBookCopy().getId());
            item.setBookCopy(copy);
            copy.setCondition(condition);
            if ("damaged".equals(condition) || "lost".equals(condition)) {
                copy.setStatus("lost".equals(condition) ? "LOST" : "DAMAGED");
                copy.setIsAvailable(false);
                if (!fineRepository.existsByLoanItemIdAndReason(item.getId(), condition)) {
                    BigDecimal compensation = resolveCompensationAmount(itemReq.compensationAmount(), copy.getBook());
                    Fine damageFine = Fine.builder()
                            .loanItem(item)
                            .member(loan.getMember())
                            .reason(condition)
                            .amount(compensation)
                            .daysOverdue(0)
                            .notes("Phạt do sách " + ("lost".equals(condition) ? "bị mất" : "bị hư hỏng"))
                            .build();
                    fineRepository.save(damageFine);
                }
            } else {
                copy.setStatus("AVAILABLE");
                copy.setIsAvailable(true);
            }
            bookCopyRepository.save(copy);
            affectedBookIds.add(copy.getBook().getId());

            if (today.isAfter(loan.getDueDate())
                    && !fineRepository.existsByLoanItemIdAndReason(item.getId(), "overdue")) {
                int daysOverdue = (int) ChronoUnit.DAYS.between(loan.getDueDate(), today);
                BigDecimal overdueAmount = libraryProperties.getOverdueFinePerDay()
                        .multiply(BigDecimal.valueOf(daysOverdue));
                if (overdueAmount.compareTo(BigDecimal.ZERO) > 0) {
                    Fine overdueFine = Fine.builder()
                            .loanItem(item)
                            .member(loan.getMember())
                            .reason("overdue")
                            .amount(overdueAmount)
                            .daysOverdue(daysOverdue)
                            .notes("Phạt quá hạn " + daysOverdue + " ngày")
                            .build();
                    fineRepository.save(overdueFine);
                }
            }
        }

        boolean allReturned = loan.getItems().stream().allMatch(i -> i.getReturnedAt() != null);
        if (allReturned) {
            loan.setReturnDate(today);
            loan.setStatus("COMPLETED");
        }
        loanRepository.save(loan);

        for (Long bookId : affectedBookIds) {
            syncBookCopyCounts(bookId);
        }

        return toResponse(findWithDetailsOrThrow(loan.getId()));
    }

    @Transactional
    public LoanDtos.LoanResponse extendLoan(Long loanId, LoanDtos.ExtendLoanRequest req) {
        Loan loan = findWithDetailsOrThrow(loanId);
        if (!"active".equals(loan.getStatus())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Chỉ có thể gia hạn phiếu mượn đang hoạt động");
        }
        if (LocalDate.now().isAfter(loan.getDueDate())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Không thể gia hạn phiếu mượn đã quá hạn");
        }
        if (!req.newDueDate().isAfter(loan.getDueDate())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Ngày gia hạn mới phải sau hạn trả hiện tại (" + loan.getDueDate() + ")");
        }

        loan.setDueDate(req.newDueDate());
        if (req.notes() != null && !req.notes().isBlank()) {
            loan.setNotes(req.notes());
        }
        loanRepository.save(loan);
        return toResponse(findWithDetailsOrThrow(loan.getId()));
    }

    @Transactional
    public int markOverdueLoans() {
        List<Loan> overdueLoans = loanRepository.findOverdueActiveLoans(LocalDate.now());
        for (Loan loan : overdueLoans) {
            loan.setStatus("overdue");
        }
        loanRepository.saveAll(overdueLoans);
        return overdueLoans.size();
    }

    // -------------------------------------------------------------------------
    // INTERNAL HELPERS
    // -------------------------------------------------------------------------

    private Loan findWithDetailsOrThrow(Long id) {
        return loanRepository.findWithDetailsById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy phiếu mượn với id: " + id));
    }

    private String generateLoanCode(LocalDate today) {
        String datePart = today.format(DateTimeFormatter.BASIC_ISO_DATE);
        String code;
        do {
            String randomPart = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
            code = "LN-" + datePart + "-" + randomPart;
        } while (loanRepository.existsByLoanCode(code));
        return code;
    }

    private BigDecimal resolveCompensationAmount(BigDecimal requestedAmount, Book book) {
        if (requestedAmount != null && requestedAmount.compareTo(BigDecimal.ZERO) > 0) {
            return requestedAmount;
        }
        if (book.getPrice() != null && book.getPrice().compareTo(BigDecimal.ZERO) > 0) {
            return book.getPrice();
        }
        return libraryProperties.getDefaultCompensationFee();
    }

    private void syncBookCopyCounts(Long bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với id: " + bookId));
        int total = bookCopyRepository.countByBookId(bookId);
        int available = bookCopyRepository.countByBookIdAndIsAvailableTrue(bookId);
        book.setTotalCopies(total);
        book.setAvailableCopies(available);
        book.setStock(available);
        bookRepository.save(book);
    }

    private LoanDtos.LoanResponse toResponse(Loan loan) {
        List<LoanDtos.LoanItemResponse> itemResponses = loan.getItems().stream()
                .map(item -> new LoanDtos.LoanItemResponse(
                        item.getId(),
                        item.getBookCopy().getId(),
                        item.getBookCopy().getBarcode(),
                        item.getBookCopy().getBook().getId(),
                        item.getBookCopy().getBook().getTitle(),
                        item.getReturnedAt(),
                        item.getConditionOnReturn(),
                        item.getNotes()
                ))
                .toList();

        return new LoanDtos.LoanResponse(
                loan.getId(),
                loan.getLoanCode(),
                loan.getMember().getId(),
                loan.getMember().getCardNumber(),
                loan.getMember().getUser().getFullName(),
                loan.getLibrarian().getId(),
                loan.getLibrarian().getFullName(),
                loan.getBorrowDate(),
                loan.getDueDate(),
                loan.getReturnDate(),
                loan.getStatus(),
                loan.getNotes(),
                itemResponses,
                loan.getCreatedAt(),
                loan.getUpdatedAt()
        );
    }

    private LoanDtos.LoanSummary toSummary(Loan loan) {
        return new LoanDtos.LoanSummary(
                loan.getId(),
                loan.getLoanCode(),
                loan.getMember().getId(),
                loan.getMember().getCardNumber(),
                loan.getMember().getUser().getFullName(),
                loan.getBorrowDate(),
                loan.getDueDate(),
                loan.getReturnDate(),
                loan.getStatus(),
                loan.getItems() != null ? loan.getItems().size() : 0
        );
    }
}
