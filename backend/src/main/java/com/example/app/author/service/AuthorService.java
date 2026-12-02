package com.example.app.author.service;

import com.example.app.author.dto.AuthorDtos;
import com.example.app.author.entity.Author;
import com.example.app.author.repository.AuthorRepository;
import com.example.app.common.exception.AppException;
import com.example.app.common.util.SlugUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthorService {
    private final AuthorRepository authorRepository;

    @Transactional(readOnly = true)
    public Page<AuthorDtos.AuthorResponse> list(
            String search, Boolean activeOnly, Pageable pageable, boolean includeInactive) {
        Pageable safePageable = sanitizePageable(pageable);
        String keyword = search != null ? search.trim() : "";
        boolean onlyActive = !includeInactive || Boolean.TRUE.equals(activeOnly);

        Page<Author> authors;
        if (!keyword.isEmpty()) {
            authors = onlyActive
                    ? authorRepository.findByFullNameContainingIgnoreCaseAndActiveTrue(keyword, safePageable)
                    : authorRepository.findByFullNameContainingIgnoreCase(keyword, safePageable);
        } else {
            authors = onlyActive
                    ? authorRepository.findByActiveTrue(safePageable)
                    : authorRepository.findAll(safePageable);
        }

        return authors.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public AuthorDtos.AuthorResponse getById(Long id, boolean includeInactive) {
        Author author = authorRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy tác giả với id: " + id));
        if (!includeInactive && !Boolean.TRUE.equals(author.getActive())) {
            throw new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy tác giả với id: " + id);
        }
        return toResponse(author);
    }

    @Transactional(readOnly = true)
    public AuthorDtos.AuthorResponse getBySlug(String slug, boolean includeInactive) {
        Author author = authorRepository.findBySlug(slug)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy tác giả với slug: " + slug));
        if (!includeInactive && !Boolean.TRUE.equals(author.getActive())) {
            throw new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy tác giả với slug: " + slug);
        }
        return toResponse(author);
    }

    @Transactional
    public AuthorDtos.AuthorResponse create(AuthorDtos.AuthorRequest req) {
        String slug = resolveSlug(req.slug(), req.fullName(), null);

        Author author = Author.builder()
                .fullName(req.fullName().trim())
                .slug(slug)
                .penName(req.penName())
                .biography(req.biography())
                .birthYear(req.birthYear())
                .deathYear(req.deathYear())
                .nationality(req.nationality())
                .photoUrl(req.photoUrl())
                .active(req.active() != null ? req.active() : true)
                .build();

        return toResponse(authorRepository.save(author));
    }

    @Transactional
    public AuthorDtos.AuthorResponse update(Long id, AuthorDtos.AuthorRequest req) {
        Author author = authorRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy tác giả với id: " + id));

        String slug = resolveSlug(req.slug(), req.fullName(), id);

        author.setFullName(req.fullName().trim());
        author.setSlug(slug);
        author.setPenName(req.penName());
        author.setBiography(req.biography());
        author.setBirthYear(req.birthYear());
        author.setDeathYear(req.deathYear());
        author.setNationality(req.nationality());
        author.setPhotoUrl(req.photoUrl());
        if (req.active() != null) {
            author.setActive(req.active());
        }

        return toResponse(author);
    }

    @Transactional
    public void delete(Long id) {
        Author author = authorRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy tác giả với id: " + id));
        authorRepository.delete(author);
    }

    private Pageable sanitizePageable(Pageable pageable) {
        int pageSize = Math.min(Math.max(1, pageable.getPageSize()), 100);
        Sort sort = pageable.getSort().isSorted() ? pageable.getSort() : Sort.by(Sort.Direction.ASC, "fullName");
        return PageRequest.of(pageable.getPageNumber(), pageSize, sort);
    }

    private String resolveSlug(String explicitSlug, String name, Long currentId) {
        String base = (explicitSlug != null && !explicitSlug.isBlank()) ? explicitSlug : name;
        String slug = SlugUtils.toSlug(base);
        if (slug.isBlank()) {
            slug = "tac-gia-" + System.currentTimeMillis();
        }

        boolean exists = currentId == null
                ? authorRepository.existsBySlugIgnoreCase(slug)
                : authorRepository.existsBySlugIgnoreCaseAndIdNot(slug, currentId);

        if (exists) {
            slug = slug + "-" + System.currentTimeMillis() % 10000;
        }
        return slug;
    }

    public AuthorDtos.AuthorResponse toResponse(Author a) {
        return new AuthorDtos.AuthorResponse(
                a.getId(),
                a.getFullName(),
                a.getSlug(),
                a.getPenName(),
                a.getBiography(),
                a.getBirthYear(),
                a.getDeathYear(),
                a.getNationality(),
                a.getPhotoUrl(),
                a.getActive(),
                a.getCreatedAt(),
                a.getUpdatedAt()
        );
    }
}
