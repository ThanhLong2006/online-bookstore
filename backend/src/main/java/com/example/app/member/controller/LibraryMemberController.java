package com.example.app.member.controller;

import com.example.app.common.exception.AppException;
import com.example.app.member.dto.LibraryMemberDtos;
import com.example.app.member.service.LibraryMemberService;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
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
@RequestMapping({"/api/readers", "/api/library-members"})
@RequiredArgsConstructor
public class LibraryMemberController {

    private final LibraryMemberService memberService;
    private final UserRepository userRepository;

    /** GET /api/readers?keyword=&page=&size= */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<Page<LibraryMemberDtos.MemberSummary>> getAll(
            @RequestParam(required = false) String keyword,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(memberService.getAll(keyword, pageable));
    }

    /** GET /api/readers/{id} */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<LibraryMemberDtos.MemberResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(memberService.getById(id));
    }

    /** GET /api/readers/card/{cardNumber} — Tra cứu nhanh bằng mã thẻ */
    @GetMapping("/card/{cardNumber}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<LibraryMemberDtos.MemberResponse> getByCard(@PathVariable String cardNumber) {
        return ResponseEntity.ok(memberService.getByCardNumber(cardNumber));
    }

    /** GET /api/readers/me — Độc giả xem thẻ của chính mình */
    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<LibraryMemberDtos.MemberResponse> getMyCard(Authentication auth) {
        User user = userRepository.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User không tồn tại"));
        return ResponseEntity.ok(memberService.getByUserId(user.getId()));
    }

    /** POST /api/readers — Tạo thẻ cho độc giả */
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<LibraryMemberDtos.MemberResponse> create(
            @Valid @RequestBody LibraryMemberDtos.CreateMemberRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(memberService.create(req));
    }

    /** PUT /api/readers/{id} — Cập nhật / khóa thẻ */
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<LibraryMemberDtos.MemberResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody LibraryMemberDtos.UpdateMemberRequest req) {
        return ResponseEntity.ok(memberService.update(id, req));
    }

    /** DELETE /api/readers/{id} — Xóa độc giả (chỉ khi chưa có lịch sử mượn) */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        memberService.delete(id);
        return ResponseEntity.ok(Map.of("message", "Đã xóa hồ sơ độc giả thành công"));
    }
}
