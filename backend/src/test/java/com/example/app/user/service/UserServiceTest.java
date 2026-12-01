package com.example.app.user.service;

import com.example.app.auth.dto.AuthDtos;
import com.example.app.common.exception.AppException;
import com.example.app.user.dto.UserProfileDtos;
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
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserService userService;

    private User sampleUser;

    @BeforeEach
    void setUp() {
        sampleUser = User.builder()
                .id(1L)
                .email("user@example.com")
                .fullName("Nguyen Van A")
                .passwordHash("hashed_old_password")
                .role(Role.USER)
                .emailVerified(true)
                .active(true)
                .build();
    }

    @Test
    @DisplayName("updateProfile() - Cập nhật thông tin hồ sơ thành công")
    void testUpdateProfileSuccess() {
        when(userRepository.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(sampleUser));
        when(userRepository.save(any(User.class))).thenReturn(sampleUser);

        UserProfileDtos.UpdateProfileRequest req = new UserProfileDtos.UpdateProfileRequest(
                "Nguyen Van B", "0901234567", "Nam", LocalDate.of(1995, 5, 20), "https://avatar.png"
        );

        AuthDtos.ProfileResponse res = userService.updateProfile("user@example.com", req);

        assertThat(res.fullName()).isEqualTo("Nguyen Van B");
        assertThat(res.phone()).isEqualTo("0901234567");
        assertThat(res.gender()).isEqualTo("Nam");
        assertThat(res.birthDate()).isEqualTo(LocalDate.of(1995, 5, 20));
        assertThat(res.avatarUrl()).isEqualTo("https://avatar.png");
    }

    @Test
    @DisplayName("changePassword() - Đổi mật khẩu thành công")
    void testChangePasswordSuccess() {
        when(userRepository.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("old_password", "hashed_old_password")).thenReturn(true);
        when(passwordEncoder.matches("new_password_123", "hashed_old_password")).thenReturn(false);
        when(passwordEncoder.encode("new_password_123")).thenReturn("hashed_new_password");

        UserProfileDtos.ChangePasswordRequest req = new UserProfileDtos.ChangePasswordRequest("old_password", "new_password_123");
        userService.changePassword("user@example.com", req);

        assertThat(sampleUser.getPasswordHash()).isEqualTo("hashed_new_password");
        verify(userRepository).save(sampleUser);
    }

    @Test
    @DisplayName("changePassword() - Mật khẩu cũ sai ném lỗi 400 Bad Request")
    void testChangePasswordWrongOldPassword() {
        when(userRepository.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("wrong_password", "hashed_old_password")).thenReturn(false);

        UserProfileDtos.ChangePasswordRequest req = new UserProfileDtos.ChangePasswordRequest("wrong_password", "new_password_123");

        assertThatThrownBy(() -> userService.changePassword("user@example.com", req))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.BAD_REQUEST)
                .hasMessageContaining("Mật khẩu hiện tại không chính xác");
    }
}
