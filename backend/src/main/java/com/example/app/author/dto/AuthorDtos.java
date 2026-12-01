package com.example.app.author.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public class AuthorDtos {
    public record AuthorRequest(
            @NotBlank(message = "Họ tên tác giả không được để trống")
            @Size(max = 120, message = "Họ tên tác giả tối đa 120 ký tự")
            String fullName,

            @Size(max = 150, message = "Slug tối đa 150 ký tự")
            String slug,

            @Size(max = 100, message = "Bút danh tối đa 100 ký tự")
            String penName,

            String biography,

            Short birthYear,

            Short deathYear,

            @Size(max = 80, message = "Quốc tịch tối đa 80 ký tự")
            String nationality,

            @Size(max = 255, message = "Photo URL tối đa 255 ký tự")
            String photoUrl,

            Boolean active
    ) {}

    public record AuthorResponse(
            Long id,
            String fullName,
            String slug,
            String penName,
            String biography,
            Short birthYear,
            Short deathYear,
            String nationality,
            String photoUrl,
            Boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record AuthorSummaryDto(
            Long id,
            String fullName,
            String slug,
            String photoUrl
    ) {}
}
