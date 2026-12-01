package com.example.app.cart.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

public class CartDtos {

    public record AddToCartRequest(
            @NotNull(message = "Book ID không được để trống")
            Long bookId,

            @NotNull(message = "Số lượng không được để trống")
            @Min(value = 1, message = "Số lượng phải ít nhất là 1")
            Integer quantity,

            String sessionId
    ) {}

    public record UpdateCartItemRequest(
            @NotNull(message = "Số lượng không được để trống")
            @Min(value = 1, message = "Số lượng phải ít nhất là 1")
            Integer quantity,

            String sessionId
    ) {}

    public record MergeCartRequest(
            @NotBlank(message = "Session ID không được để trống")
            String sessionId
    ) {}

    public record CartItemResponse(
            Long id,
            Long bookId,
            String bookTitle,
            String bookSlug,
            String coverImage,
            BigDecimal originalPrice,
            BigDecimal price,
            Short discountPercent,
            Integer stock,
            Integer quantity,
            BigDecimal subtotal
    ) {}

    public record CartResponse(
            List<CartItemResponse> items,
            int totalItems,
            BigDecimal totalPrice
    ) {}
}
