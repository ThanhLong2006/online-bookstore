package com.example.app.category.repository;

import com.example.app.category.entity.Category;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {
    @EntityGraph(attributePaths = "parent")
    List<Category> findAllByOrderByDisplayOrderAscIdAsc();

    @EntityGraph(attributePaths = "parent")
    List<Category> findByActiveTrueOrderByDisplayOrderAscIdAsc();

    @EntityGraph(attributePaths = "parent")
    List<Category> findByParentIsNullAndActiveTrueOrderByDisplayOrderAscIdAsc();

    @EntityGraph(attributePaths = "parent")
    List<Category> findByParentIdAndActiveTrueOrderByDisplayOrderAscIdAsc(Long parentId);

    @EntityGraph(attributePaths = "parent")
    List<Category> findByParentIdOrderByDisplayOrderAscIdAsc(Long parentId);

    @EntityGraph(attributePaths = "parent")
    Optional<Category> findBySlug(String slug);

    boolean existsBySlugIgnoreCase(String slug);

    boolean existsBySlugIgnoreCaseAndIdNot(String slug, Long id);
}
