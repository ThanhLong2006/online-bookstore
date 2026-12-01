package com.example.app.book.dto;

import com.example.app.author.dto.AuthorDtos.AuthorSummaryDto;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

public class BookDtos {

    public record BookRequest(
            @NotBlank(message = "Tên sách không được để trống")
            @Size(max = 255, message = "Tên sách tối đa 255 ký tự")
            String title,

            @Size(max = 300, message = "Slug tối đa 300 ký tự")
            String slug,

            @Size(max = 255, message = "Tiêu đề phụ tối đa 255 ký tự")
            String subtitle,

            @Size(max = 20, message = "ISBN tối đa 20 ký tự")
            String isbn,

            @Size(max = 20, message = "ISBN13 tối đa 20 ký tự")
            String isbn13,

            String description,

            @Size(max = 500, message = "Mô tả ngắn tối đa 500 ký tự")
            String shortDescription,

            @NotNull(message = "Giá sách không được để trống")
            @DecimalMin(value = "0.0", message = "Giá sách không được âm")
            BigDecimal price,

            @DecimalMin(value = "0.0", message = "Giá khuyến mãi không được âm")
            BigDecimal salePrice,

            @NotNull(message = "Số lượng tồn kho không được để trống")
            @Min(value = 0, message = "Số lượng tồn kho không được âm")
            Integer stock,

            @Min(value = 1, message = "Số trang phải lớn hơn 0")
            Short pageCount,

            LocalDate publishDate,

            @Size(max = 50, message = "Ngôn ngữ tối đa 50 ký tự")
            String language,

            @Size(max = 50, message = "Định dạng tối đa 50 ký tự")
            String format,

            @DecimalMin(value = "0.0", message = "Khối lượng không được âm")
            BigDecimal weight,

            @Size(max = 50, message = "Kích thước tối đa 50 ký tự")
            String dimensions,

            Long publisherId,

            @Size(max = 255, message = "Ảnh bìa tối đa 255 ký tự")
            String coverImage,

            List<String> images,

            Boolean isFeatured,

            Boolean isNew,

            Boolean isBestseller,

            @Pattern(regexp = "^(draft|published|discontinued)$", message = "Trạng thái chỉ có thể là draft, published hoặc discontinued")
            String status,

            Set<Long> authorIds,

            Set<Long> categoryIds
    ) {}

    public record BookSummaryResponse(
            Long id,
            String title,
            String slug,
            String subtitle,
            String shortDescription,
            BigDecimal price,
            BigDecimal salePrice,
            Short discountPercent,
            Integer stock,
            Integer totalCopies,
            Integer availableCopies,
            String coverImage,
            BigDecimal ratingAvg,
            Integer ratingCount,
            Integer soldCount,
            Integer viewCount,
            Boolean isFeatured,
            Boolean isNew,
            Boolean isBestseller,
            String status,
            Long publisherId,
            String publisherName,
            List<AuthorSummaryDto> authors,
            List<CategorySummaryDto> categories,
            Instant createdAt
    ) {}

    public record BookDetailResponse(
            Long id,
            String isbn,
            String isbn13,
            String title,
            String slug,
            String subtitle,
            String description,
            String shortDescription,
            BigDecimal price,
            BigDecimal salePrice,
            Short discountPercent,
            Integer stock,
            Integer totalCopies,
            Integer availableCopies,
            Short pageCount,
            LocalDate publishDate,
            String language,
            String format,
            BigDecimal weight,
            String dimensions,
            PublisherSummaryDto publisher,
            String coverImage,
            List<String> images,
            BigDecimal ratingAvg,
            Integer ratingCount,
            Integer soldCount,
            Integer viewCount,
            Boolean isFeatured,
            Boolean isNew,
            Boolean isBestseller,
            String status,
            List<AuthorSummaryDto> authors,
            List<CategorySummaryDto> categories,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record PublisherSummaryDto(
            Long id,
            String name,
            String slug
    ) {}

    public record CategorySummaryDto(
            Long id,
            String name,
            String slug
    ) {}
}
