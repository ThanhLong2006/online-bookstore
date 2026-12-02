package com.example.app.contact.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class ContactDtos {
    private ContactDtos() {}

    public enum Topic {
        ORDER,
        RETURN,
        PAYMENT,
        SUGGEST,
        OTHER
    }

    public record ContactRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Email @Size(max = 254) String email,
            @Size(max = 30) String phone,
            Topic topic,
            @NotBlank @Size(max = 5000) String message
    ) {}
}
