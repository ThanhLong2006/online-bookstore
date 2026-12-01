package com.example.app.admin.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;

/**
 * DTO cho các API Quản trị người dùng (ADMIN only).
 * Không bao giờ trả về passwordHash trong bất kỳ response nào.
 */
public class AdminUserDtos {

    // ─────────────────────── Request ───────────────────────

    /**
     * Tạo tài khoản nhân viên mới (STAFF hoặc LIBRARIAN).
     * ADMIN không thể tự tạo thêm ADMIN qua API này.
     */
    public record CreateStaffRequest(
            @Email(message = "Email không hợp lệ")
            @NotBlank(message = "Email không được để trống")
            String email,

            @NotBlank(message = "Họ và tên không được để trống")
            @Size(min = 2, max = 120, message = "Họ và tên phải từ 2–120 ký tự")
            String fullName,

            @NotBlank(message = "Mật khẩu không được để trống")
            @Pattern(regexp = "^.{8,72}$", message = "Mật khẩu phải từ 8 đến 72 ký tự")
            String password,

            /** Chỉ chấp nhận STAFF hoặc LIBRARIAN */
            @NotNull(message = "Vai trò không được để trống")
            String role,

            @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
            String phone,

            @Size(max = 10, message = "Giới tính tối đa 10 ký tự")
            String gender,

            LocalDate birthDate
    ) {}

    /**
     * Cập nhật vai trò người dùng.
     */
    public record UpdateRoleRequest(
            @NotNull(message = "Vai trò không được để trống")
            String role
    ) {}

    /**
     * Khoá hoặc mở khoá tài khoản người dùng.
     */
    public record SetActiveRequest(
            @NotNull(message = "Trạng thái active không được để trống")
            Boolean active
    ) {}

    /**
     * Đặt lại mật khẩu cho người dùng (ADMIN).
     */
    public record ResetPasswordRequest(
            @NotBlank(message = "Mật khẩu mới không được để trống")
            @Pattern(regexp = "^.{8,72}$", message = "Mật khẩu phải từ 8 đến 72 ký tự")
            String newPassword
    ) {}

    // ─────────────────────── Response ───────────────────────

    /**
     * Thông tin người dùng trả về cho ADMIN.
     * Không chứa passwordHash.
     */
    public record UserResponse(
            Long id,
            String email,
            String fullName,
            String role,
            boolean active,
            boolean emailVerified,
            String phone,
            String gender,
            LocalDate birthDate,
            String avatarUrl,
            Instant lastLogin,
            Instant createdAt,
            Instant updatedAt
    ) {}
}
