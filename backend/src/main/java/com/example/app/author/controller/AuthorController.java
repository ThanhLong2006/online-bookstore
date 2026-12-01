package com.example.app.author.controller;

import com.example.app.author.dto.AuthorDtos;
import com.example.app.author.service.AuthorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/authors")
@RequiredArgsConstructor
public class AuthorController {
    private final AuthorService authorService;

    @GetMapping
    public ResponseEntity<Page<AuthorDtos.AuthorResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false, defaultValue = "true") Boolean activeOnly,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(authorService.list(search, activeOnly, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AuthorDtos.AuthorResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(authorService.getById(id));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<AuthorDtos.AuthorResponse> getBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(authorService.getBySlug(slug));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<AuthorDtos.AuthorResponse> create(@Valid @RequestBody AuthorDtos.AuthorRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authorService.create(req));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<AuthorDtos.AuthorResponse> update(@PathVariable Long id, @Valid @RequestBody AuthorDtos.AuthorRequest req) {
        return ResponseEntity.ok(authorService.update(id, req));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        authorService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
