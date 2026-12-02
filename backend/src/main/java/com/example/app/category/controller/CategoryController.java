package com.example.app.category.controller;

import com.example.app.category.dto.CategoryDtos;
import com.example.app.category.service.CategoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import com.example.app.security.CatalogAccess;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
public class CategoryController {
    private final CategoryService categoryService;

    @GetMapping
    public ResponseEntity<List<CategoryDtos.CategoryResponse>> getAll(
            @RequestParam(required = false, defaultValue = "true") Boolean activeOnly,
            Authentication authentication) {
        return ResponseEntity.ok(categoryService.getAllCategories(
                activeOnly, CatalogAccess.canManageCatalog(authentication)));
    }

    @GetMapping("/tree")
    public ResponseEntity<List<CategoryDtos.CategoryTreeResponse>> getTree() {
        return ResponseEntity.ok(categoryService.getCategoryTree());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CategoryDtos.CategoryResponse> getById(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(categoryService.getById(id, CatalogAccess.canManageCatalog(authentication)));
    }

    @GetMapping("/{id}/children")
    public ResponseEntity<List<CategoryDtos.CategoryResponse>> getChildren(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(categoryService.getChildren(id, CatalogAccess.canManageCatalog(authentication)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<CategoryDtos.CategoryResponse> create(@Valid @RequestBody CategoryDtos.CategoryRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(categoryService.create(req));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<CategoryDtos.CategoryResponse> update(@PathVariable Long id, @Valid @RequestBody CategoryDtos.CategoryRequest req) {
        return ResponseEntity.ok(categoryService.update(id, req));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        categoryService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
