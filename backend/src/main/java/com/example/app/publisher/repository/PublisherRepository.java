package com.example.app.publisher.repository;

import com.example.app.publisher.entity.Publisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PublisherRepository extends JpaRepository<Publisher, Long> {
    Page<Publisher> findByNameContainingIgnoreCaseAndActiveTrue(String keyword, Pageable pageable);

    Page<Publisher> findByNameContainingIgnoreCase(String keyword, Pageable pageable);

    Page<Publisher> findByActiveTrue(Pageable pageable);

    Optional<Publisher> findBySlug(String slug);

    boolean existsBySlugIgnoreCase(String slug);

    boolean existsBySlugIgnoreCaseAndIdNot(String slug, Long id);
}
