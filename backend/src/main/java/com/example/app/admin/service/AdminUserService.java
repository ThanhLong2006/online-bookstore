package com.example.app.admin.service;

import com.example.app.admin.dto.AdminUserDtos;
import com.example.app.common.exception.AppException;
import com.example.app.user.entity.Role;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.PreparedStatementCallback;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumSet;
import java.util.Set;

/**
 * Nghiệp vụ quản trị người dùng – chỉ ADMIN được gọi.
 * Không bao giờ trả về passwordHash.
 */
@Service
@RequiredArgsConstructor
public class AdminUserService {

    private static final long ADMIN_MUTATION_LOCK_KEY = 0x4C494252415259L;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;

    /** Vai trò hợp lệ khi tạo nhân viên mới (không cho tạo thêm ADMIN qua API này). */
    private static final Set<Role> STAFF_ROLES = EnumSet.of(Role.STAFF, Role.LIBRARIAN);

    // ─────────────────────── Danh sách ───────────────────────

    /**
     * Tìm kiếm người dùng với bộ lọc: email, role, active.
     */
    @Transactional(readOnly = true)
    public Page<AdminUserDtos.UserResponse> listUsers(
            String email, String roleStr, Boolean active,
            int page, int size) {

        Role role = parseRoleNullable(roleStr);
        PageRequest pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return userRepository.findWithFilters(
                        (email != null && !email.isBlank()) ? email.trim() : null,
                        role, active, pageable)
                .map(this::toResponse);
    }

    // ─────────────────────── Chi tiết ───────────────────────

    @Transactional(readOnly = true)
    public AdminUserDtos.UserResponse getUser(Long id) {
        return toResponse(findOrThrow(id));
    }

    // ─────────────────────── Tạo nhân viên ───────────────────────

    @Transactional
    public AdminUserDtos.UserResponse createStaff(AdminUserDtos.CreateStaffRequest req) {
        Role role = parseRole(req.role());
        if (!STAFF_ROLES.contains(role)) {
            throw new AppException(HttpStatus.BAD_REQUEST,
                    "Chỉ được tạo tài khoản với vai trò STAFF hoặc LIBRARIAN");
        }
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw new AppException(HttpStatus.CONFLICT, "Email đã tồn tại trong hệ thống");
        }
        User user = User.builder()
                .email(req.email().trim().toLowerCase())
                .fullName(req.fullName().trim())
                .passwordHash(passwordEncoder.encode(req.password()))
                .role(role)
                .phone(req.phone())
                .gender(req.gender())
                .birthDate(req.birthDate())
                .emailVerified(true)   // Nhân viên do ADMIN tạo, không cần verify email
                .active(true)
                .build();
        return toResponse(userRepository.save(user));
    }

    // ─────────────────────── Cập nhật vai trò ───────────────────────

    @Transactional
    @CacheEvict(cacheNames = "profile", key = "#result.email()")
    public AdminUserDtos.UserResponse updateRole(Long id, AdminUserDtos.UpdateRoleRequest req) {
        Role newRole = parseRole(req.role());
        lockAdminMutations();
        User user = findForUpdateOrThrow(id);
        if (user.getRole() == Role.ADMIN && user.isActive() && newRole != Role.ADMIN) {
            long activeAdminCount = userRepository.countByRoleAndActiveTrue(Role.ADMIN);
            if (activeAdminCount <= 1) {
                throw new AppException(HttpStatus.CONFLICT,
                        "Không thể thay đổi vai trò của ADMIN hoạt động cuối cùng");
            }
        }
        user.setRole(newRole);
        return toResponse(userRepository.save(user));
    }

    // ─────────────────────── Khoá / Mở khoá ───────────────────────

    @Transactional
    @CacheEvict(cacheNames = "profile", key = "#result.email()")
    public AdminUserDtos.UserResponse setActive(Long id, AdminUserDtos.SetActiveRequest req) {
        lockAdminMutations();
        User user = findForUpdateOrThrow(id);
        if (!req.active() && user.getRole() == Role.ADMIN && user.isActive()) {
            long activeAdminCount = userRepository.countByRoleAndActiveTrue(Role.ADMIN);
            if (activeAdminCount <= 1) {
                throw new AppException(HttpStatus.CONFLICT,
                        "Không thể khoá tài khoản ADMIN duy nhất đang hoạt động");
            }
        }
        user.setActive(req.active());
        return toResponse(userRepository.save(user));
    }

    // ─────────────────────── Đặt lại mật khẩu ───────────────────────

    @Transactional
    public void resetPassword(Long id, AdminUserDtos.ResetPasswordRequest req) {
        User user = findOrThrow(id);
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }

    // ─────────────────────── Helpers ───────────────────────

    private User findOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND,
                        "Không tìm thấy người dùng với id: " + id));
    }

    private User findForUpdateOrThrow(Long id) {
        return userRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND,
                        "Không tìm thấy người dùng với id: " + id));
    }

    private void lockAdminMutations() {
        jdbcTemplate.execute("SELECT pg_advisory_xact_lock(?)", (PreparedStatementCallback<Void>) statement -> {
            statement.setLong(1, ADMIN_MUTATION_LOCK_KEY);
            statement.execute();
            return null;
        });
    }

    private Role parseRole(String roleStr) {
        try {
            return Role.valueOf(roleStr.toUpperCase());
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new AppException(HttpStatus.BAD_REQUEST,
                    "Vai trò không hợp lệ: " + roleStr + ". Phải là USER, STAFF, LIBRARIAN hoặc ADMIN");
        }
    }

    private Role parseRoleNullable(String roleStr) {
        if (roleStr == null || roleStr.isBlank()) return null;
        return parseRole(roleStr);
    }

    AdminUserDtos.UserResponse toResponse(User u) {
        return new AdminUserDtos.UserResponse(
                u.getId(),
                u.getEmail(),
                u.getFullName(),
                u.getRole().name(),
                u.isActive(),
                u.isEmailVerified(),
                u.getPhone(),
                u.getGender(),
                u.getBirthDate(),
                u.getAvatarUrl(),
                u.getLastLogin(),
                u.getCreatedAt(),
                u.getUpdatedAt()
        );
    }
}
