package com.example.app.admin.service;

import com.example.app.admin.dto.AdminUserDtos;
import com.example.app.common.exception.AppException;
import com.example.app.user.entity.Role;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminUserServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;

    @InjectMocks private AdminUserService service;

    private User buildUser(Long id, String email, Role role, boolean active) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        u.setFullName("Tên " + id);
        u.setPasswordHash("hashed");
        u.setRole(role);
        u.setActive(active);
        u.setEmailVerified(true);
        return u;
    }

    // ─────────────── listUsers ───────────────

    @Test
    @DisplayName("listUsers: trả về Page<UserResponse> không lộ passwordHash")
    void testListUsersDoesNotLeakPassword() {
        User user = buildUser(1L, "staff@lib.vn", Role.STAFF, true);
        when(userRepository.findWithFilters(isNull(), isNull(), isNull(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(user)));

        Page<AdminUserDtos.UserResponse> result = service.listUsers(null, null, null, 0, 20);

        assertThat(result.getContent()).hasSize(1);
        AdminUserDtos.UserResponse resp = result.getContent().get(0);
        assertThat(resp.email()).isEqualTo("staff@lib.vn");
        assertThat(resp.role()).isEqualTo("STAFF");
        // Không có trường passwordHash trong UserResponse record
    }

    // ─────────────── getUser ───────────────

    @Test
    @DisplayName("getUser: không tìm thấy ném 404")
    void testGetUserNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.getUser(99L))
                .isInstanceOf(AppException.class)
                .hasMessageContaining("99");
    }

    @Test
    @DisplayName("getUser: tìm thấy trả về response")
    void testGetUserFound() {
        User user = buildUser(1L, "admin@lib.vn", Role.ADMIN, true);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        AdminUserDtos.UserResponse resp = service.getUser(1L);
        assertThat(resp.email()).isEqualTo("admin@lib.vn");
        assertThat(resp.role()).isEqualTo("ADMIN");
    }

    // ─────────────── createStaff ───────────────

    @Test
    @DisplayName("createStaff: tạo STAFF thành công")
    void testCreateStaffSuccess() {
        AdminUserDtos.CreateStaffRequest req = new AdminUserDtos.CreateStaffRequest(
                "newstaff@lib.vn", "Nhân Viên", "password123", "STAFF", null, null, null
        );
        when(userRepository.existsByEmailIgnoreCase("newstaff@lib.vn")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("hashed_pass");
        User saved = buildUser(5L, "newstaff@lib.vn", Role.STAFF, true);
        when(userRepository.save(any(User.class))).thenReturn(saved);

        AdminUserDtos.UserResponse resp = service.createStaff(req);
        assertThat(resp.role()).isEqualTo("STAFF");
        assertThat(resp.emailVerified()).isTrue(); // Admin-tạo → emailVerified = true
    }

    @Test
    @DisplayName("createStaff: email đã tồn tại ném 409 CONFLICT")
    void testCreateStaffEmailDuplicate() {
        AdminUserDtos.CreateStaffRequest req = new AdminUserDtos.CreateStaffRequest(
                "exist@lib.vn", "Nhân Viên", "password123", "STAFF", null, null, null
        );
        when(userRepository.existsByEmailIgnoreCase("exist@lib.vn")).thenReturn(true);

        assertThatThrownBy(() -> service.createStaff(req))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> assertThat(((AppException) ex).getStatus()).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    @DisplayName("createStaff: role ADMIN bị từ chối 400")
    void testCreateStaffWithAdminRoleForbidden() {
        AdminUserDtos.CreateStaffRequest req = new AdminUserDtos.CreateStaffRequest(
                "newadmin@lib.vn", "Admin Mới", "password123", "ADMIN", null, null, null
        );
        // Không stub existsByEmailIgnoreCase vì validation role xảy ra TRƯỚC khi kiểm tra email
        assertThatThrownBy(() -> service.createStaff(req))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> assertThat(((AppException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    @DisplayName("createStaff: role không hợp lệ ném 400")
    void testCreateStaffInvalidRole() {
        AdminUserDtos.CreateStaffRequest req = new AdminUserDtos.CreateStaffRequest(
                "x@lib.vn", "X", "password123", "SUPER_ADMIN", null, null, null
        );
        assertThatThrownBy(() -> service.createStaff(req))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> assertThat(((AppException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    // ─────────────── updateRole ───────────────

    @Test
    @DisplayName("updateRole: thay đổi USER → LIBRARIAN thành công")
    void testUpdateRoleSuccess() {
        User user = buildUser(3L, "user@lib.vn", Role.USER, true);
        when(userRepository.findById(3L)).thenReturn(Optional.of(user));
        when(userRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AdminUserDtos.UpdateRoleRequest req = new AdminUserDtos.UpdateRoleRequest("LIBRARIAN");
        AdminUserDtos.UserResponse resp = service.updateRole(3L, req);
        assertThat(resp.role()).isEqualTo("LIBRARIAN");
    }

    @Test
    @DisplayName("updateRole: role không hợp lệ ném 400")
    void testUpdateRoleInvalid() {
        // parseRole được gọi TRƯỚC findOrThrow, nên findById không được gọi
        AdminUserDtos.UpdateRoleRequest req = new AdminUserDtos.UpdateRoleRequest("WRONG_ROLE");
        assertThatThrownBy(() -> service.updateRole(3L, req))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> assertThat(((AppException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    // ─────────────── setActive ───────────────

    @Test
    @DisplayName("setActive: khoá tài khoản USER thành công")
    void testSetActiveLocksUser() {
        User user = buildUser(4L, "user@lib.vn", Role.USER, true);
        when(userRepository.findById(4L)).thenReturn(Optional.of(user));
        when(userRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AdminUserDtos.SetActiveRequest req = new AdminUserDtos.SetActiveRequest(false);
        AdminUserDtos.UserResponse resp = service.setActive(4L, req);
        assertThat(resp.active()).isFalse();
    }

    @Test
    @DisplayName("setActive: mở khoá tài khoản thành công")
    void testSetActiveUnlocksUser() {
        User user = buildUser(4L, "user@lib.vn", Role.USER, false);
        when(userRepository.findById(4L)).thenReturn(Optional.of(user));
        when(userRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AdminUserDtos.SetActiveRequest req = new AdminUserDtos.SetActiveRequest(true);
        AdminUserDtos.UserResponse resp = service.setActive(4L, req);
        assertThat(resp.active()).isTrue();
    }

    // ─────────────── resetPassword ───────────────

    @Test
    @DisplayName("resetPassword: đặt lại mật khẩu thành công")
    void testResetPasswordSuccess() {
        User user = buildUser(1L, "staff@lib.vn", Role.STAFF, true);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("newSecurePass1")).thenReturn("hashed_new");
        when(userRepository.save(any())).thenReturn(user);

        service.resetPassword(1L, new AdminUserDtos.ResetPasswordRequest("newSecurePass1"));

        verify(passwordEncoder).encode("newSecurePass1");
        verify(userRepository).save(user);
        assertThat(user.getPasswordHash()).isEqualTo("hashed_new");
    }
}
