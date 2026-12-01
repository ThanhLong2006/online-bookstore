package com.example.app.admin.controller;

import com.example.app.admin.dto.AdminUserDtos;
import com.example.app.admin.service.AdminUserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * API Quản trị người dùng – chỉ ADMIN được phép truy cập.
 *
 * GET    /api/admin/users              Danh sách người dùng (phân trang, lọc)
 * GET    /api/admin/users/{id}         Chi tiết người dùng
 * POST   /api/admin/users              Tạo tài khoản nhân viên (STAFF / LIBRARIAN)
 * PATCH  /api/admin/users/{id}/role    Thay đổi vai trò
 * PATCH  /api/admin/users/{id}/active  Khoá / Mở khoá tài khoản
 * PATCH  /api/admin/users/{id}/reset-password  Đặt lại mật khẩu
 */
@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminUserController {

    private final AdminUserService adminUserService;

    /** Danh sách người dùng với bộ lọc tuỳ chọn. */
    @GetMapping
    public ResponseEntity<Page<AdminUserDtos.UserResponse>> listUsers(
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size
    ) {
        return ResponseEntity.ok(adminUserService.listUsers(email, role, active, page, size));
    }

    /** Chi tiết một người dùng theo id. */
    @GetMapping("/{id}")
    public ResponseEntity<AdminUserDtos.UserResponse> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(adminUserService.getUser(id));
    }

    /** Tạo tài khoản nhân viên mới (STAFF hoặc LIBRARIAN). */
    @PostMapping
    public ResponseEntity<AdminUserDtos.UserResponse> createStaff(
            @Valid @RequestBody AdminUserDtos.CreateStaffRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminUserService.createStaff(req));
    }

    /** Thay đổi vai trò người dùng. */
    @PatchMapping("/{id}/role")
    public ResponseEntity<AdminUserDtos.UserResponse> updateRole(
            @PathVariable Long id,
            @Valid @RequestBody AdminUserDtos.UpdateRoleRequest req
    ) {
        return ResponseEntity.ok(adminUserService.updateRole(id, req));
    }

    /** Khoá hoặc mở khoá tài khoản người dùng. */
    @PatchMapping("/{id}/active")
    public ResponseEntity<AdminUserDtos.UserResponse> setActive(
            @PathVariable Long id,
            @Valid @RequestBody AdminUserDtos.SetActiveRequest req
    ) {
        return ResponseEntity.ok(adminUserService.setActive(id, req));
    }

    /** Đặt lại mật khẩu cho người dùng. */
    @PatchMapping("/{id}/reset-password")
    public ResponseEntity<Void> resetPassword(
            @PathVariable Long id,
            @Valid @RequestBody AdminUserDtos.ResetPasswordRequest req
    ) {
        adminUserService.resetPassword(id, req);
        return ResponseEntity.noContent().build();
    }
}
