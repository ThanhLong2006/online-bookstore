package com.example.app.fine.controller;

import com.example.app.fine.dto.FineDtos;
import com.example.app.fine.service.FineService;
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

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/api/fines")
@RequiredArgsConstructor
public class FineController {

    private final FineService fineService;

    /** GET /api/fines?memberId=&paid=&page=&size= */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<Page<FineDtos.FineResponse>> getAll(
            @RequestParam(required = false) Long memberId,
            @RequestParam(required = false) Boolean paid,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(fineService.getAll(memberId, paid, pageable));
    }

    /** GET /api/fines/my — Độc giả xem các khoản phạt của mình */
    @GetMapping("/my")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Page<FineDtos.FineResponse>> getMyFines(
            Authentication auth,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(fineService.getMyFines(auth.getName(), pageable));
    }

    /** GET /api/fines/my/unpaid-total — Tổng tiền phạt chưa đóng của mình */
    @GetMapping("/my/unpaid-total")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, BigDecimal>> getMyUnpaidTotal(Authentication auth) {
        return ResponseEntity.ok(Map.of("unpaidTotal", fineService.getMyUnpaidTotal(auth.getName())));
    }

    /** GET /api/fines/reader/{readerId}/unpaid-total — Tổng tiền phạt chưa đóng của 1 độc giả */
    @GetMapping("/reader/{readerId}/unpaid-total")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<Map<String, BigDecimal>> getReaderUnpaidTotal(@PathVariable Long readerId) {
        return ResponseEntity.ok(Map.of("unpaidTotal", fineService.getReaderUnpaidTotal(readerId)));
    }

    /** GET /api/fines/{id} */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<FineDtos.FineResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(fineService.getById(id));
    }

    /** POST /api/fines — Tạo khoản phạt thủ công */
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<FineDtos.FineResponse> create(
            @Valid @RequestBody FineDtos.CreateFineRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(fineService.create(req));
    }

    /** POST /api/fines/{id}/pay — Xác nhận thanh toán tiền phạt */
    @PostMapping("/{id}/pay")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<FineDtos.FineResponse> payFine(
            @PathVariable Long id,
            @RequestBody(required = false) FineDtos.PayFineRequest req,
            Authentication auth) {
        return ResponseEntity.ok(fineService.payFine(id, req, auth.getName()));
    }
}
