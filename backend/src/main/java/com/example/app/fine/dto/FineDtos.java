package com.example.app.fine.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.Instant;

public class FineDtos {

    // -------------------------------------------------------------------------
    // REQUEST DTOs
    // -------------------------------------------------------------------------

    public record CreateFineRequest(
            @NotNull(message = "loanItemId là bắt buộc")
            Long loanItemId,

            @Pattern(regexp = "overdue|damaged|lost",
                     message = "reason phải là: overdue, damaged, lost")
            String reason,

            @NotNull(message = "Số tiền phạt là bắt buộc")
            @DecimalMin(value = "1", message = "Số tiền phạt phải lớn hơn 0")
            BigDecimal amount,

            @Min(value = 0, message = "Số ngày quá hạn không được âm")
            Integer daysOverdue,

            String notes
    ) {}

    public record PayFineRequest(
            String notes
    ) {}

    // -------------------------------------------------------------------------
    // RESPONSE DTOs
    // -------------------------------------------------------------------------

    public record FineResponse(
            Long id,
            Long loanItemId,
            String loanCode,
            String bookTitle,
            String barcode,
            Long memberId,
            String cardNumber,
            String memberName,
            String reason,
            BigDecimal amount,
            Integer daysOverdue,
            Boolean paid,
            Instant paidAt,
            Long paidById,
            String paidByName,
            String notes,
            Instant createdAt,
            Instant updatedAt
    ) {}
}
