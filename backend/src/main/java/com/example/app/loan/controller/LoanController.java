package com.example.app.loan.controller;

import com.example.app.loan.dto.LoanDtos;
import com.example.app.loan.service.LoanService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping({"/api/borrowings", "/api/loans"})
@RequiredArgsConstructor
public class LoanController {

    private final LoanService loanService;

    /** GET /api/borrowings?status=&memberId=&page=&size= */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<Page<LoanDtos.LoanSummary>> getAll(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long memberId,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(loanService.getAll(status, memberId, pageable));
    }

    /** GET /api/borrowings/my — Độc giả xem lịch sử mượn sách của mình */
    @GetMapping("/my")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Page<LoanDtos.LoanSummary>> getMyLoans(
            Authentication auth,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(loanService.getMyLoans(auth.getName(), pageable));
    }

    /** GET /api/borrowings/reader/{readerId} — Lịch sử mượn theo độc giả */
    @GetMapping("/reader/{readerId}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<Page<LoanDtos.LoanSummary>> getByReader(
            @PathVariable Long readerId,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(loanService.getByReader(readerId, pageable));
    }

    /** GET /api/borrowings/overdue — Danh sách phiếu mượn quá hạn kèm ước tính tiền phạt */
    @GetMapping("/overdue")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<Page<LoanDtos.OverdueLoanSummary>> getOverdue(
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(loanService.getOverdueLoans(pageable));
    }

    /** GET /api/borrowings/{id} */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<LoanDtos.LoanResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(loanService.getById(id));
    }

    /** GET /api/borrowings/code/{loanCode} */
    @GetMapping("/code/{loanCode}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<LoanDtos.LoanResponse> getByCode(@PathVariable String loanCode) {
        return ResponseEntity.ok(loanService.getByCode(loanCode));
    }

    /** POST /api/borrowings — Tạo phiếu mượn mới */
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<LoanDtos.LoanResponse> create(
            @Valid @RequestBody LoanDtos.CreateLoanRequest req,
            Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(loanService.createLoan(req, auth.getName()));
    }

    /** POST /api/borrowings/{id}/return — Trả sách (toàn bộ hoặc từng cuốn) */
    @PostMapping("/{id}/return")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<LoanDtos.LoanResponse> returnLoan(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) LoanDtos.ReturnLoanRequest req) {
        return ResponseEntity.ok(loanService.returnLoan(id, req));
    }

    /** PUT /api/borrowings/{id}/extend — Gia hạn phiếu mượn */
    @PutMapping("/{id}/extend")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<LoanDtos.LoanResponse> extendLoan(
            @PathVariable Long id,
            @Valid @RequestBody LoanDtos.ExtendLoanRequest req) {
        return ResponseEntity.ok(loanService.extendLoan(id, req));
    }

    /** POST /api/borrowings/mark-overdue — Quét và đánh dấu các phiếu quá hạn */
    @PostMapping("/mark-overdue")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<Map<String, Object>> markOverdue() {
        int updatedCount = loanService.markOverdueLoans();
        return ResponseEntity.ok(Map.of(
                "message", "Đã cập nhật trạng thái quá hạn",
                "updatedCount", updatedCount
        ));
    }
}
