package com.example.app.member.dto;

import jakarta.validation.constraints.*;

import java.time.Instant;
import java.time.LocalDate;

public class LibraryMemberDtos {

    // -------------------------------------------------------------------------
    // REQUEST DTOs
    // -------------------------------------------------------------------------

    /** Tạo thẻ thư viện cho user đã có tài khoản */
    public record CreateMemberRequest(
            @NotNull(message = "userId là bắt buộc")
            Long userId,

            @NotBlank(message = "Mã thẻ là bắt buộc")
            @Size(max = 20)
            String cardNumber,

            @NotNull(message = "Ngày hết hạn là bắt buộc")
            @Future(message = "Ngày hết hạn phải ở tương lai")
            LocalDate cardExpiryDate,

            @Min(value = 1, message = "Giới hạn mượn tối thiểu là 1")
            @Max(value = 20, message = "Giới hạn mượn tối đa là 20")
            Short maxBorrowLimit,

            String notes
    ) {}

    public record UpdateMemberRequest(
            LocalDate cardExpiryDate,

            @Min(1) @Max(20)
            Short maxBorrowLimit,

            Boolean isActive,
            String notes
    ) {}

    // -------------------------------------------------------------------------
    // RESPONSE DTOs
    // -------------------------------------------------------------------------

    public record MemberResponse(
            Long id,
            Long userId,
            String userEmail,
            String userFullName,
            String userPhone,
            String cardNumber,
            LocalDate cardExpiryDate,
            Short maxBorrowLimit,
            Integer totalBorrowed,
            Boolean isActive,
            String notes,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record MemberSummary(
            Long id,
            String cardNumber,
            String userFullName,
            String userEmail,
            Boolean isActive,
            LocalDate cardExpiryDate
    ) {}
}
