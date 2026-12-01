package com.example.app.publisher.controller;

import com.example.app.publisher.dto.PublisherDtos;
import com.example.app.publisher.service.PublisherService;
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
@RequestMapping("/api/publishers")
@RequiredArgsConstructor
public class PublisherController {
    private final PublisherService publisherService;

    @GetMapping
    public ResponseEntity<Page<PublisherDtos.PublisherResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false, defaultValue = "true") Boolean activeOnly,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(publisherService.list(search, activeOnly, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PublisherDtos.PublisherResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(publisherService.getById(id));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<PublisherDtos.PublisherResponse> getBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(publisherService.getBySlug(slug));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<PublisherDtos.PublisherResponse> create(@Valid @RequestBody PublisherDtos.PublisherRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(publisherService.create(req));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<PublisherDtos.PublisherResponse> update(@PathVariable Long id, @Valid @RequestBody PublisherDtos.PublisherRequest req) {
        return ResponseEntity.ok(publisherService.update(id, req));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        publisherService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
