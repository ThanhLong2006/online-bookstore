package com.example.app.fine.service;

import com.example.app.common.exception.AppException;
import com.example.app.fine.dto.FineDtos;
import com.example.app.fine.entity.Fine;
import com.example.app.fine.repository.FineRepository;
import com.example.app.loan.entity.LoanItem;
import com.example.app.loan.repository.LoanItemRepository;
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

@Service
@RequiredArgsConstructor
public class FineService {

    private final FineRepository fineRepository;
    private final LoanItemRepository loanItemRepository;
    private final LibraryMemberRepository memberRepository;
    private final UserRepository userRepository;

    // -------------------------------------------------------------------------
    // QUERIES
    // -------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public Page<FineDtos.FineResponse> getAll(Long memberId, Boolean paid, Pageable pageable) {
        Page<Fine> page;
        if (memberId != null && paid != null) {
            page = fineRepository.findByMemberIdAndPaid(memberId, paid, pageable);
        } else if (memberId != null) {
            page = fineRepository.findByMemberId(memberId, pageable);
        } else if (paid != null) {
            page = fineRepository.findByPaid(paid, pageable);
        } else {
            page = fineRepository.findAllWithDetails(pageable);
        }
        return page.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<FineDtos.FineResponse> getMyFines(String userEmail, Pageable pageable) {
        LibraryMember member = getMemberByEmail(userEmail);
        return fineRepository.findByMemberId(member.getId(), pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public BigDecimal getMyUnpaidTotal(String userEmail) {
        LibraryMember member = getMemberByEmail(userEmail);
        return fineRepository.sumUnpaidAmountByMemberId(member.getId());
    }

    @Transactional(readOnly = true)
    public BigDecimal getReaderUnpaidTotal(Long readerId) {
        if (!memberRepository.existsById(readerId)) {
            throw new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy độc giả với id: " + readerId);
        }
        return fineRepository.sumUnpaidAmountByMemberId(readerId);
    }

    @Transactional(readOnly = true)
    public FineDtos.FineResponse getById(Long id) {
        return toResponse(findWithDetailsOrThrow(id));
    }

    // -------------------------------------------------------------------------
    // COMMANDS
    // -------------------------------------------------------------------------

    @Transactional
    public FineDtos.FineResponse create(FineDtos.CreateFineRequest req) {
        LoanItem item = loanItemRepository.findByIdForUpdate(req.loanItemId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy chi tiết mượn với id: " + req.loanItemId()));

        String reason = req.reason() != null ? req.reason() : "overdue";
        if (fineRepository.existsByLoanItemIdAndReason(item.getId(), reason)) {
            throw new AppException(HttpStatus.CONFLICT,
                    "Khoản phạt '" + reason + "' đã tồn tại cho chi tiết mượn id=" + item.getId());
        }

        Fine fine = Fine.builder()
                .loanItem(item)
                .member(item.getLoan().getMember())
                .reason(reason)
                .amount(req.amount())
                .daysOverdue(req.daysOverdue() != null ? req.daysOverdue() : 0)
                .paid(false)
                .notes(req.notes())
                .build();

        fine = fineRepository.save(fine);
        return toResponse(findWithDetailsOrThrow(fine.getId()));
    }

    @Transactional
    public FineDtos.FineResponse payFine(Long id, FineDtos.PayFineRequest req, String staffEmail) {
        Fine fine = fineRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy khoản phạt với id: " + id));
        if (Boolean.TRUE.equals(fine.getPaid())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Khoản phạt này đã được thanh toán trước đó");
        }

        User staff = userRepository.findByEmailIgnoreCase(staffEmail)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy thông tin nhân viên"));

        fine.setPaid(true);
        fine.setPaidAt(Instant.now());
        fine.setPaidBy(staff);
        if (req != null && req.notes() != null && !req.notes().isBlank()) {
            fine.setNotes(req.notes());
        }

        fineRepository.save(fine);
        return toResponse(findWithDetailsOrThrow(fine.getId()));
    }

    // -------------------------------------------------------------------------
    // HELPERS
    // -------------------------------------------------------------------------

    private Fine findWithDetailsOrThrow(Long id) {
        return fineRepository.findWithDetailsById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy khoản phạt với id: " + id));
    }

    private LibraryMember getMemberByEmail(String userEmail) {
        User user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User không tồn tại"));
        return memberRepository.findByUserId(user.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Bạn chưa có thẻ thư viện"));
    }

    private FineDtos.FineResponse toResponse(Fine f) {
        return new FineDtos.FineResponse(
                f.getId(),
                f.getLoanItem().getId(),
                f.getLoanItem().getLoan().getLoanCode(),
                f.getLoanItem().getBookCopy().getBook().getTitle(),
                f.getLoanItem().getBookCopy().getBarcode(),
                f.getMember().getId(),
                f.getMember().getCardNumber(),
                f.getMember().getUser().getFullName(),
                f.getReason(),
                f.getAmount(),
                f.getDaysOverdue(),
                f.getPaid(),
                f.getPaidAt(),
                f.getPaidBy() != null ? f.getPaidBy().getId() : null,
                f.getPaidBy() != null ? f.getPaidBy().getFullName() : null,
                f.getNotes(),
                f.getCreatedAt(),
                f.getUpdatedAt()
        );
    }
}
