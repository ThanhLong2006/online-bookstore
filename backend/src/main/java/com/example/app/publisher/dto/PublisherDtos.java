package com.example.app.publisher.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public class PublisherDtos {
    public record PublisherRequest(
            @NotBlank(message = "Tên nhà xuất bản không được để trống")
            @Size(max = 150, message = "Tên nhà xuất bản tối đa 150 ký tự")
            String name,

            @Size(max = 180, message = "Slug tối đa 180 ký tự")
            String slug,

            String description,

            @Size(max = 255, message = "Logo URL tối đa 255 ký tự")
            String logoUrl,

            @Size(max = 255, message = "Website tối đa 255 ký tự")
            String website,

            Short foundedYear,

            @Size(max = 100, message = "Quốc gia tối đa 100 ký tự")
            String country,

            Boolean active
    ) {}

    public record PublisherResponse(
            Long id,
            String name,
            String slug,
            String description,
            String logoUrl,
            String website,
            Short foundedYear,
            String country,
            Boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {}
}
