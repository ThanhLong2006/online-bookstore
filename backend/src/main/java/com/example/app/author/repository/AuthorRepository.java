package com.example.app.author.repository;

import com.example.app.author.entity.Author;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AuthorRepository extends JpaRepository<Author, Long> {
    Page<Author> findByFullNameContainingIgnoreCaseAndActiveTrue(String keyword, Pageable pageable);

    Page<Author> findByFullNameContainingIgnoreCase(String keyword, Pageable pageable);

    Page<Author> findByActiveTrue(Pageable pageable);

    Optional<Author> findBySlug(String slug);

    boolean existsBySlugIgnoreCase(String slug);

    boolean existsBySlugIgnoreCaseAndIdNot(String slug, Long id);
}
