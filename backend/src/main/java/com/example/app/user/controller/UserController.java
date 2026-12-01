package com.example.app.user.controller;

import com.example.app.auth.dto.AuthDtos;
import com.example.app.user.dto.UserProfileDtos;
import com.example.app.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {
    private final UserService userService;

    @PutMapping("/profile")
    public ResponseEntity<AuthDtos.ProfileResponse> updateProfile(
            Authentication authentication,
            @Valid @RequestBody UserProfileDtos.UpdateProfileRequest req
    ) {
        return ResponseEntity.ok(userService.updateProfile(authentication.getName(), req));
    }

    @PutMapping("/change-password")
    public ResponseEntity<Void> changePassword(
            Authentication authentication,
            @Valid @RequestBody UserProfileDtos.ChangePasswordRequest req
    ) {
        userService.changePassword(authentication.getName(), req);
        return ResponseEntity.noContent().build();
    }
}
