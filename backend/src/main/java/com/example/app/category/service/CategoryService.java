package com.example.app.category.service;

import com.example.app.category.dto.CategoryDtos;
import com.example.app.category.entity.Category;
import com.example.app.category.repository.CategoryRepository;
import com.example.app.common.exception.AppException;
import com.example.app.common.util.SlugUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CategoryService {
    private final CategoryRepository categoryRepository;

    @Transactional(readOnly = true)
    public List<CategoryDtos.CategoryResponse> getAllCategories(Boolean activeOnly, boolean includeInactive) {
        List<Category> categories = !includeInactive || Boolean.TRUE.equals(activeOnly)
                ? categoryRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc()
                : categoryRepository.findAllByOrderByDisplayOrderAscIdAsc();
        return categories.stream()
                .filter(category -> includeInactive || CategoryVisibility.isPubliclyVisible(category))
                .map(category -> toResponse(category, includeInactive))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CategoryDtos.CategoryTreeResponse> getCategoryTree() {
        List<Category> all = categoryRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc()
                .stream()
                .filter(CategoryVisibility::isPubliclyVisible)
                .toList();
        Map<Long, List<Category>> childrenMap = all.stream()
                .filter(c -> c.getParent() != null)
                .collect(Collectors.groupingBy(c -> c.getParent().getId()));

        return all.stream()
                .filter(c -> c.getParent() == null)
                .map(root -> buildTree(root, childrenMap))
                .toList();
    }

    @Transactional(readOnly = true)
    public CategoryDtos.CategoryResponse getById(Long id, boolean includeInactive) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục với id: " + id));
        if (!includeInactive && !CategoryVisibility.isPubliclyVisible(category)) {
            throw new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục với id: " + id);
        }
        return toResponse(category, includeInactive);
    }

    @Transactional(readOnly = true)
    public List<CategoryDtos.CategoryResponse> getChildren(Long parentId, boolean includeInactive) {
        Category parent = categoryRepository.findById(parentId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục cha với id: " + parentId));
        if (!includeInactive && !CategoryVisibility.isPubliclyVisible(parent)) {
            throw new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục cha với id: " + parentId);
        }
        List<Category> children = includeInactive
                ? categoryRepository.findByParentIdOrderByDisplayOrderAscIdAsc(parentId)
                : categoryRepository.findByParentIdAndActiveTrueOrderByDisplayOrderAscIdAsc(parentId);
        return children
                .stream()
                .filter(child -> includeInactive || CategoryVisibility.isPubliclyVisible(child))
                .map(child -> toResponse(child, includeInactive))
                .toList();
    }

    @Transactional
    public CategoryDtos.CategoryResponse create(CategoryDtos.CategoryRequest req) {
        String slug = resolveSlug(req.slug(), req.name(), null);

        Category parent = null;
        if (req.parentId() != null) {
            parent = categoryRepository.findById(req.parentId())
                    .orElseThrow(() -> new AppException(HttpStatus.BAD_REQUEST, "Danh mục cha không tồn tại: " + req.parentId()));
        }

        Category category = Category.builder()
                .name(req.name().trim())
                .slug(slug)
                .parent(parent)
                .description(req.description())
                .imageUrl(req.imageUrl())
                .displayOrder(req.displayOrder() != null ? req.displayOrder() : 0)
                .active(req.active() != null ? req.active() : true)
                .build();

        return toResponse(categoryRepository.save(category));
    }

    @Transactional
    public CategoryDtos.CategoryResponse update(Long id, CategoryDtos.CategoryRequest req) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục với id: " + id));

        String slug = resolveSlug(req.slug(), req.name(), id);

        Category parent = null;
        if (req.parentId() != null) {
            if (req.parentId().equals(id)) {
                throw new AppException(HttpStatus.BAD_REQUEST, "Danh mục không thể làm cha của chính nó");
            }
            parent = categoryRepository.findById(req.parentId())
                    .orElseThrow(() -> new AppException(HttpStatus.BAD_REQUEST, "Danh mục cha không tồn tại: " + req.parentId()));
        }

        category.setName(req.name().trim());
        category.setSlug(slug);
        category.setParent(parent);
        category.setDescription(req.description());
        category.setImageUrl(req.imageUrl());
        if (req.displayOrder() != null) {
            category.setDisplayOrder(req.displayOrder());
        }
        if (req.active() != null) {
            category.setActive(req.active());
        }

        return toResponse(category);
    }

    @Transactional
    public void delete(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục với id: " + id));
        categoryRepository.delete(category);
    }

    private String resolveSlug(String explicitSlug, String name, Long currentId) {
        String base = (explicitSlug != null && !explicitSlug.isBlank()) ? explicitSlug : name;
        String slug = SlugUtils.toSlug(base);
        if (slug.isBlank()) {
            slug = "danh-muc-" + System.currentTimeMillis();
        }

        boolean exists = currentId == null
                ? categoryRepository.existsBySlugIgnoreCase(slug)
                : categoryRepository.existsBySlugIgnoreCaseAndIdNot(slug, currentId);

        if (exists) {
            slug = slug + "-" + System.currentTimeMillis() % 10000;
        }
        return slug;
    }

    private CategoryDtos.CategoryTreeResponse buildTree(Category cat, Map<Long, List<Category>> childrenMap) {
        List<Category> children = childrenMap.getOrDefault(cat.getId(), List.of());
        List<CategoryDtos.CategoryTreeResponse> childDtos = children.stream()
                .map(c -> buildTree(c, childrenMap))
                .toList();

        return new CategoryDtos.CategoryTreeResponse(
                cat.getId(),
                cat.getName(),
                cat.getSlug(),
                cat.getDescription(),
                cat.getImageUrl(),
                cat.getDisplayOrder(),
                cat.getActive(),
                childDtos
        );
    }

    public CategoryDtos.CategoryResponse toResponse(Category c) {
        return toResponse(c, true);
    }

    private CategoryDtos.CategoryResponse toResponse(Category c, boolean includeInactive) {
        Category parent = c.getParent();
        boolean includeParent = parent != null
                && (includeInactive || CategoryVisibility.isPubliclyVisible(parent));
        return new CategoryDtos.CategoryResponse(
                c.getId(),
                c.getName(),
                c.getSlug(),
                includeParent ? parent.getId() : null,
                includeParent ? parent.getName() : null,
                c.getDescription(),
                c.getImageUrl(),
                c.getDisplayOrder(),
                c.getActive(),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }
}
