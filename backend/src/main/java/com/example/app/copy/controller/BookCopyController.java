package com.example.app.copy.controller;

import com.example.app.copy.dto.BookCopyDtos;
import com.example.app.copy.service.BookCopyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/book-copies")
@RequiredArgsConstructor
public class BookCopyController {

    private final BookCopyService bookCopyService;

    // -------------------------------------------------------------------------
    // PUBLIC — Độc giả xem bản sao khả dụng
    // -------------------------------------------------------------------------

    /** GET /api/book-copies/book/{bookId}/available — Bản sao khả dụng (PUBLIC) */
    @GetMapping("/book/{bookId}/available")
    public ResponseEntity<List<BookCopyDtos.BookCopySummary>> getAvailable(@PathVariable Long bookId) {
        return ResponseEntity.ok(bookCopyService.getAvailableCopies(bookId));
    }

    // -------------------------------------------------------------------------
    // ADMIN / STAFF / LIBRARIAN — Quản lý bản sao
    // -------------------------------------------------------------------------

    /** GET /api/book-copies?bookId=&status=&keyword=&page=&size= */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<Page<BookCopyDtos.BookCopyResponse>> getAll(
            @RequestParam(required = false) Long bookId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(bookCopyService.getAll(bookId, status, keyword, pageable));
    }

    /** GET /api/book-copies/book/{bookId} — Danh sách bản sao theo sách */
    @GetMapping("/book/{bookId}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<Page<BookCopyDtos.BookCopyResponse>> getByBook(
            @PathVariable Long bookId,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(bookCopyService.getByBook(bookId, pageable));
    }

    /** GET /api/book-copies/{id} — Chi tiết 1 bản sao */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<BookCopyDtos.BookCopyResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(bookCopyService.getById(id));
    }

    /** GET /api/book-copies/barcode/{barcode} — Tra cứu bằng mã vạch */
    @GetMapping("/barcode/{barcode}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<BookCopyDtos.BookCopyResponse> getByBarcode(@PathVariable String barcode) {
        return ResponseEntity.ok(bookCopyService.getByBarcode(barcode));
    }

    /** POST /api/book-copies — Nhập bản sao mới vào kho */
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<BookCopyDtos.BookCopyResponse> create(
            @Valid @RequestBody BookCopyDtos.CreateBookCopyRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bookCopyService.create(req));
    }

    /** POST /api/book-copies/batch — Nhập nhiều bản sao cùng lúc cho 1 đầu sách */
    @PostMapping("/batch")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<List<BookCopyDtos.BookCopyResponse>> createBatch(
            @Valid @RequestBody BookCopyDtos.BatchCreateBookCopyRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bookCopyService.createBatch(req));
    }

    /** PUT /api/book-copies/{id} — Cập nhật tình trạng / trạng thái / vị trí bản sao */
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<BookCopyDtos.BookCopyResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody BookCopyDtos.UpdateBookCopyRequest req) {
        return ResponseEntity.ok(bookCopyService.update(id, req));
    }

    /** DELETE /api/book-copies/{id} — Xóa bản sao (chỉ ADMIN, không xóa nếu đã/đang mượn) */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        bookCopyService.delete(id);
        return ResponseEntity.ok(Map.of("message", "Đã xóa bản sao thành công"));
    }
}
