package com.example.app.copy.service;

import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.common.exception.AppException;
import com.example.app.copy.dto.BookCopyDtos;
import com.example.app.copy.entity.BookCopy;
import com.example.app.copy.repository.BookCopyRepository;
import com.example.app.loan.repository.LoanItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class BookCopyService {

    private final BookCopyRepository bookCopyRepository;
    private final BookRepository bookRepository;
    private final LoanItemRepository loanItemRepository;

    // -------------------------------------------------------------------------
    // QUERIES
    // -------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public Page<BookCopyDtos.BookCopyResponse> getAll(Long bookId, String status, String keyword, Pageable pageable) {
        String normalizedStatus = (status != null && !status.isBlank()) ? status.trim().toUpperCase() : null;
        String normalizedKeyword = (keyword != null && !keyword.isBlank()) ? keyword.trim() : null;
        return bookCopyRepository.searchCopies(bookId, normalizedStatus, normalizedKeyword, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<BookCopyDtos.BookCopyResponse> getByBook(Long bookId, Pageable pageable) {
        bookRepository.findById(bookId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với id: " + bookId));
        return bookCopyRepository.findByBookId(bookId, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<BookCopyDtos.BookCopySummary> getAvailableCopies(Long bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với id: " + bookId));
        if (!"published".equalsIgnoreCase(book.getStatus())) {
            throw new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với id: " + bookId);
        }
        return bookCopyRepository.findAvailableByBookId(bookId)
                .stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public BookCopyDtos.BookCopyResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    @Transactional(readOnly = true)
    public BookCopyDtos.BookCopyResponse getByBarcode(String barcode) {
        BookCopy copy = bookCopyRepository.findByBarcode(barcode)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy bản sao với mã vạch: " + barcode));
        return toResponse(copy);
    }

    // -------------------------------------------------------------------------
    // COMMANDS
    // -------------------------------------------------------------------------

    @Transactional
    public BookCopyDtos.BookCopyResponse create(BookCopyDtos.CreateBookCopyRequest req) {
        if (bookCopyRepository.existsByBarcode(req.barcode())) {
            throw new AppException(HttpStatus.CONFLICT, "Mã vạch '" + req.barcode() + "' đã tồn tại");
        }

        Book book = bookRepository.findById(req.bookId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với id: " + req.bookId()));

        String condition = req.condition() != null ? req.condition() : "good";
        String status = resolveStatusFromCondition(condition);
        boolean available = "AVAILABLE".equals(status);

        BookCopy copy = BookCopy.builder()
                .book(book)
                .barcode(req.barcode())
                .condition(condition)
                .status(status)
                .shelfLocation(req.shelfLocation())
                .acquiredDate(req.acquiredDate())
                .notes(req.notes())
                .isAvailable(available)
                .build();

        copy = bookCopyRepository.save(copy);
        updateBookCopyCounts(book);
        return toResponse(copy);
    }

    @Transactional
    public List<BookCopyDtos.BookCopyResponse> createBatch(BookCopyDtos.BatchCreateBookCopyRequest req) {
        Set<String> uniqueBarcodes = new LinkedHashSet<>(req.barcodes());
        if (uniqueBarcodes.size() != req.barcodes().size()) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Danh sách mã vạch gửi lên bị trùng lặp");
        }

        List<String> barcodeList = new ArrayList<>(uniqueBarcodes);
        if (bookCopyRepository.existsByBarcodeIn(barcodeList)) {
            throw new AppException(HttpStatus.CONFLICT, "Một hoặc nhiều mã vạch đã tồn tại trong hệ thống");
        }

        Book book = bookRepository.findById(req.bookId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với id: " + req.bookId()));

        String condition = req.condition() != null ? req.condition() : "good";
        String status = resolveStatusFromCondition(condition);
        boolean available = "AVAILABLE".equals(status);

        List<BookCopy> copies = new ArrayList<>();
        for (String barcode : barcodeList) {
            copies.add(BookCopy.builder()
                    .book(book)
                    .barcode(barcode)
                    .condition(condition)
                    .status(status)
                    .shelfLocation(req.shelfLocation())
                    .acquiredDate(req.acquiredDate())
                    .notes(req.notes())
                    .isAvailable(available)
                    .build());
        }

        List<BookCopy> saved = bookCopyRepository.saveAll(copies);
        updateBookCopyCounts(book);
        return saved.stream().map(this::toResponse).toList();
    }

    @Transactional
    public BookCopyDtos.BookCopyResponse update(Long id, BookCopyDtos.UpdateBookCopyRequest req) {
        BookCopy copy = findOrThrow(id);

        if (req.condition() != null) {
            copy.setCondition(req.condition());
        }
        if (req.status() != null) {
            copy.setStatus(req.status());
            copy.setIsAvailable("AVAILABLE".equals(req.status()));
        } else if (req.isAvailable() != null) {
            copy.setIsAvailable(req.isAvailable());
            if (Boolean.TRUE.equals(req.isAvailable())) {
                copy.setStatus("AVAILABLE");
            }
        }
        if ("damaged".equals(copy.getCondition()) || "lost".equals(copy.getCondition())) {
            copy.setIsAvailable(false);
            if ("AVAILABLE".equals(copy.getStatus())) {
                copy.setStatus("lost".equals(copy.getCondition()) ? "LOST" : "DAMAGED");
            }
        }
        if (req.shelfLocation() != null) copy.setShelfLocation(req.shelfLocation());
        if (req.notes() != null) copy.setNotes(req.notes());

        copy = bookCopyRepository.save(copy);
        updateBookCopyCounts(copy.getBook());
        return toResponse(copy);
    }

    @Transactional
    public void delete(Long id) {
        BookCopy copy = findOrThrow(id);
        if ("BORROWED".equals(copy.getStatus()) || loanItemRepository.existsByBookCopyId(id)) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    "Không thể xóa bản sao đang được mượn hoặc đã có lịch sử mượn sách"
            );
        }
        Book book = copy.getBook();
        bookCopyRepository.delete(copy);
        updateBookCopyCounts(book);
    }

    // -------------------------------------------------------------------------
    // INTERNAL HELPERS
    // -------------------------------------------------------------------------

    private BookCopy findOrThrow(Long id) {
        return bookCopyRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy bản sao với id: " + id));
    }

    private String resolveStatusFromCondition(String condition) {
        if ("damaged".equals(condition)) return "DAMAGED";
        if ("lost".equals(condition)) return "LOST";
        return "AVAILABLE";
    }

    /** Đồng bộ total_copies và available_copies lên bảng books */
    private void updateBookCopyCounts(Book book) {
        int total = bookCopyRepository.countByBookId(book.getId());
        int available = bookCopyRepository.countByBookIdAndIsAvailableTrue(book.getId());
        book.setTotalCopies(total);
        book.setAvailableCopies(available);
        book.setStock(available);
        bookRepository.save(book);
    }

    private BookCopyDtos.BookCopyResponse toResponse(BookCopy copy) {
        return new BookCopyDtos.BookCopyResponse(
                copy.getId(),
                copy.getBook().getId(),
                copy.getBook().getTitle(),
                copy.getBarcode(),
                copy.getCondition(),
                copy.getStatus(),
                copy.getShelfLocation(),
                copy.getIsAvailable(),
                copy.getAcquiredDate(),
                copy.getNotes(),
                copy.getCreatedAt(),
                copy.getUpdatedAt()
        );
    }

    private BookCopyDtos.BookCopySummary toSummary(BookCopy copy) {
        return new BookCopyDtos.BookCopySummary(
                copy.getId(),
                copy.getBarcode(),
                copy.getCondition(),
                copy.getStatus(),
                copy.getShelfLocation(),
                copy.getIsAvailable()
        );
    }
}
