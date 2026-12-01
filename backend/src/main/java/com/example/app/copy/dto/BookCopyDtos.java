package com.example.app.copy.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public class BookCopyDtos {

    // -------------------------------------------------------------------------
    // REQUEST DTOs
    // -------------------------------------------------------------------------

    public record CreateBookCopyRequest(
            @NotNull(message = "bookId là bắt buộc")
            Long bookId,

            @NotBlank(message = "Mã vạch là bắt buộc")
            @Size(max = 50)
            String barcode,

            @Pattern(regexp = "new|good|fair|poor|damaged|lost",
                     message = "condition phải là: new, good, fair, poor, damaged, lost")
            String condition,

            @Size(max = 50)
            String shelfLocation,

            LocalDate acquiredDate,
            String notes
    ) {}

    public record BatchCreateBookCopyRequest(
            @NotNull(message = "bookId là bắt buộc")
            Long bookId,

            @NotEmpty(message = "Danh sách mã vạch không được rỗng")
            List<@NotBlank(message = "Mã vạch không được rỗng") @Size(max = 50) String> barcodes,

            @Pattern(regexp = "new|good|fair|poor|damaged|lost",
                     message = "condition phải là: new, good, fair, poor, damaged, lost")
            String condition,

            @Size(max = 50)
            String shelfLocation,

            LocalDate acquiredDate,
            String notes
    ) {}

    public record UpdateBookCopyRequest(
            @Pattern(regexp = "new|good|fair|poor|damaged|lost",
                     message = "condition phải là: new, good, fair, poor, damaged, lost")
            String condition,

            @Pattern(regexp = "AVAILABLE|BORROWED|LOST|DAMAGED|MAINTENANCE",
                     message = "status phải là: AVAILABLE, BORROWED, LOST, DAMAGED, MAINTENANCE")
            String status,

            @Size(max = 50)
            String shelfLocation,

            Boolean isAvailable,
            String notes
    ) {}

    // -------------------------------------------------------------------------
    // RESPONSE DTOs
    // -------------------------------------------------------------------------

    public record BookCopyResponse(
            Long id,
            Long bookId,
            String bookTitle,
            String barcode,
            String condition,
            String status,
            String shelfLocation,
            Boolean isAvailable,
            LocalDate acquiredDate,
            String notes,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record BookCopySummary(
            Long id,
            String barcode,
            String condition,
            String status,
            String shelfLocation,
            Boolean isAvailable
    ) {}
}
