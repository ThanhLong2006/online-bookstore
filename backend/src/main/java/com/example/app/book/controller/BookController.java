package com.example.app.book.controller;

import com.example.app.book.dto.BookDtos;
import com.example.app.book.service.BookService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import com.example.app.security.CatalogAccess;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/books")
@RequiredArgsConstructor
public class BookController {
    private final BookService bookService;

    @GetMapping
    public ResponseEntity<Page<BookDtos.BookSummaryResponse>> list(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long authorId,
            @RequestParam(required = false) Long publisherId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false, defaultValue = "published") String status,
            @RequestParam(required = false) Boolean isFeatured,
            @RequestParam(required = false) Boolean isBestseller,
            @RequestParam(required = false) Boolean isNew,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "12") int size,
            @RequestParam(required = false, defaultValue = "newest") String sort,
            Authentication authentication
    ) {
        Sort sortOrder = parseSort(sort);
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100), sortOrder);

        return ResponseEntity.ok(bookService.list(
                keyword, categoryId, authorId, publisherId,
                minPrice, maxPrice, status, isFeatured, isBestseller, isNew, pageable,
                CatalogAccess.canManageCatalog(authentication)
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BookDtos.BookDetailResponse> getById(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(bookService.getById(id, CatalogAccess.canManageCatalog(authentication)));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<BookDtos.BookDetailResponse> getBySlug(
            @PathVariable String slug,
            Authentication authentication) {
        return ResponseEntity.ok(bookService.getBySlug(slug, CatalogAccess.canManageCatalog(authentication)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<BookDtos.BookDetailResponse> create(@Valid @RequestBody BookDtos.BookRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bookService.create(req));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<BookDtos.BookDetailResponse> update(@PathVariable Long id, @Valid @RequestBody BookDtos.BookRequest req) {
        return ResponseEntity.ok(bookService.update(id, req));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        bookService.delete(id);
        return ResponseEntity.noContent().build();
    }

    private Sort parseSort(String sort) {
        if (sort == null) return Sort.by(Sort.Direction.DESC, "createdAt");
        return switch (sort.trim().toLowerCase()) {
            case "price_asc", "price-asc" -> Sort.by(Sort.Direction.ASC, "price");
            case "price_desc", "price-desc" -> Sort.by(Sort.Direction.DESC, "price");
            case "bestseller" -> Sort.by(Sort.Direction.DESC, "soldCount");
            case "rating" -> Sort.by(Sort.Direction.DESC, "ratingAvg");
            case "views" -> Sort.by(Sort.Direction.DESC, "viewCount");
            case "oldest" -> Sort.by(Sort.Direction.ASC, "createdAt");
            default -> Sort.by(Sort.Direction.DESC, "createdAt");
        };
    }
}
