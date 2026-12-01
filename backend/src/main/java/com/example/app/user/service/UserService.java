package com.example.app.user.service;

import com.example.app.auth.dto.AuthDtos;
import com.example.app.common.exception.AppException;
import com.example.app.user.dto.UserProfileDtos;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    @CacheEvict(cacheNames = "profile", key = "#email")
    public AuthDtos.ProfileResponse updateProfile(String email, UserProfileDtos.UpdateProfileRequest req) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng"));

        user.setFullName(req.fullName().trim());
        user.setPhone(req.phone());
        user.setGender(req.gender());
        user.setBirthDate(req.birthDate());
        user.setAvatarUrl(req.avatarUrl());

        userRepository.save(user);

        return new AuthDtos.ProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getRole().name(),
                user.isEmailVerified(),
                user.getPhone(),
                user.getAvatarUrl(),
                user.getGender(),
                user.getBirthDate()
        );
    }

    @Transactional
    public void changePassword(String email, UserProfileDtos.ChangePasswordRequest req) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng"));

        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Mật khẩu hiện tại không chính xác");
        }

        if (passwordEncoder.matches(req.newPassword(), user.getPasswordHash())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Mật khẩu mới không được trùng với mật khẩu hiện tại");
        }

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }
}
