package com.example.app.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class UserProfileDtos {

    public record UpdateProfileRequest(
            @NotBlank(message = "Họ và tên không được để trống")
            @Size(min = 2, max = 120, message = "Họ và tên phải từ 2 đến 120 ký tự")
            String fullName,

            @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
            String phone,

            @Size(max = 10, message = "Giới tính tối đa 10 ký tự")
            String gender,

            LocalDate birthDate,

            @Size(max = 255, message = "Avatar URL tối đa 255 ký tự")
            String avatarUrl
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Mật khẩu hiện tại không được để trống")
            String currentPassword,

            @NotBlank(message = "Mật khẩu mới không được để trống")
            @Pattern(regexp = "^.{8,72}$", message = "Mật khẩu mới phải từ 8 đến 72 ký tự")
            String newPassword
    ) {}
}
