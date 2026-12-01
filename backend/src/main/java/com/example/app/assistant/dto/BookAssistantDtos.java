package com.example.app.assistant.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class BookAssistantDtos {
    private BookAssistantDtos() {}

    public enum Task {
        RECOMMEND,
        SUMMARIZE
    }

    public record BookContext(
            @NotBlank @Size(max = 250) String title,
            @Size(max = 5) List<@Size(max = 120) String> authors,
            @Size(max = 12000) String description
    ) {}

    public record BookAssistantRequest(
            @NotNull Task task,
            @NotBlank @Size(max = 500) String prompt,
            @Valid BookContext book,
            @Size(max = 12) List<@Valid BookContext> catalog
    ) {}

    public record BookAssistantResponse(String answer) {}
}
