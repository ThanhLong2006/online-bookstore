package com.example.app.assistant.controller;

import com.example.app.assistant.dto.BookAssistantDtos.BookAssistantRequest;
import com.example.app.assistant.dto.BookAssistantDtos.BookAssistantResponse;
import com.example.app.assistant.service.GeminiBookAssistantService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/assistant")
@RequiredArgsConstructor
public class BookAssistantController {
    private final GeminiBookAssistantService assistantService;

    @PostMapping("/books")
    public ResponseEntity<BookAssistantResponse> ask(
            @Valid @RequestBody BookAssistantRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(assistantService.answer(request, httpRequest.getRemoteAddr()));
    }
}
