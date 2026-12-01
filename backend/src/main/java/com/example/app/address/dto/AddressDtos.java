package com.example.app.address.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public class AddressDtos {

    public record AddressRequest(
            @NotBlank(message = "Họ tên người nhận không được để trống")
            @Size(max = 100, message = "Họ tên người nhận tối đa 100 ký tự")
            String fullName,

            @NotBlank(message = "Số điện thoại không được để trống")
            @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
            String phone,

            @NotBlank(message = "Địa chỉ chi tiết không được để trống")
            @Size(max = 255, message = "Địa chỉ chi tiết tối đa 255 ký tự")
            String addressLine,

            @Size(max = 100, message = "Phường/Xã tối đa 100 ký tự")
            String ward,

            @Size(max = 100, message = "Quận/Huyện tối đa 100 ký tự")
            String district,

            @NotBlank(message = "Tỉnh/Thành phố không được để trống")
            @Size(max = 100, message = "Tỉnh/Thành phố tối đa 100 ký tự")
            String province,

            @Size(max = 20, message = "Mã bưu điện tối đa 20 ký tự")
            String postalCode,

            Boolean isDefault
    ) {}

    public record AddressResponse(
            Long id,
            String fullName,
            String phone,
            String addressLine,
            String ward,
            String district,
            String province,
            String postalCode,
            Boolean isDefault,
            Instant createdAt,
            Instant updatedAt
    ) {}
}
