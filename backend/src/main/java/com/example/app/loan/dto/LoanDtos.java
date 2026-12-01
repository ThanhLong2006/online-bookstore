package com.example.app.loan.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public class LoanDtos {

    // -------------------------------------------------------------------------
    // REQUEST DTOs
    // -------------------------------------------------------------------------

    public record CreateLoanRequest(
            @NotNull(message = "memberId là bắt buộc")
            Long memberId,

            @NotEmpty(message = "Phải chọn ít nhất 1 bản sao sách để mượn")
            List<Long> bookCopyIds,

            LocalDate dueDate,

            String notes
    ) {}

    public record ReturnItemRequest(
            @NotNull(message = "loanItemId là bắt buộc")
            Long loanItemId,

            @Pattern(regexp = "good|fair|poor|damaged|lost",
                     message = "conditionOnReturn phải là: good, fair, poor, damaged, lost")
            String conditionOnReturn,

            BigDecimal compensationAmount,

            String notes
    ) {}

    public record ReturnLoanRequest(
            @Valid
            List<ReturnItemRequest> items
    ) {}

    public record ExtendLoanRequest(
            @NotNull(message = "newDueDate là bắt buộc")
            LocalDate newDueDate,
            String notes
    ) {}

    // -------------------------------------------------------------------------
    // RESPONSE DTOs
    // -------------------------------------------------------------------------

    public record LoanItemResponse(
            Long id,
            Long bookCopyId,
            String barcode,
            Long bookId,
            String bookTitle,
            Instant returnedAt,
            String conditionOnReturn,
            String notes
    ) {}

    public record LoanResponse(
            Long id,
            String loanCode,
            Long memberId,
            String cardNumber,
            String memberName,
            Long librarianId,
            String librarianName,
            LocalDate borrowDate,
            LocalDate dueDate,
            LocalDate returnDate,
            String status,
            String notes,
            List<LoanItemResponse> items,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record LoanSummary(
            Long id,
            String loanCode,
            Long memberId,
            String cardNumber,
            String memberName,
            LocalDate borrowDate,
            LocalDate dueDate,
            LocalDate returnDate,
            String status,
            int itemCount
    ) {}

    public record OverdueLoanSummary(
            Long id,
            String loanCode,
            Long memberId,
            String cardNumber,
            String memberName,
            String memberPhone,
            LocalDate borrowDate,
            LocalDate dueDate,
            long daysOverdue,
            int unreturnedCount,
            BigDecimal estimatedFine
    ) {}
}
