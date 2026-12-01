package com.example.app.category.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public class CategoryDtos {
    public record CategoryRequest(
            @NotBlank(message = "Tên danh mục không được để trống")
            @Size(max = 100, message = "Tên danh mục tối đa 100 ký tự")
            String name,

            @Size(max = 130, message = "Slug tối đa 130 ký tự")
            String slug,

            Long parentId,

            String description,

            @Size(max = 255, message = "Image URL tối đa 255 ký tự")
            String imageUrl,

            Integer displayOrder,

            Boolean active
    ) {}

    public record CategoryResponse(
            Long id,
            String name,
            String slug,
            Long parentId,
            String parentName,
            String description,
            String imageUrl,
            Integer displayOrder,
            Boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record CategoryTreeResponse(
            Long id,
            String name,
            String slug,
            String description,
            String imageUrl,
            Integer displayOrder,
            Boolean active,
            List<CategoryTreeResponse> children
    ) {}
}
