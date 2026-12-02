package com.example.app.publisher.service;

import com.example.app.common.exception.AppException;
import com.example.app.common.util.SlugUtils;
import com.example.app.publisher.dto.PublisherDtos;
import com.example.app.publisher.entity.Publisher;
import com.example.app.publisher.repository.PublisherRepository;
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
public class PublisherService {
    private final PublisherRepository publisherRepository;

    @Transactional(readOnly = true)
    public Page<PublisherDtos.PublisherResponse> list(
            String search, Boolean activeOnly, Pageable pageable, boolean includeInactive) {
        Pageable safePageable = sanitizePageable(pageable);
        String keyword = search != null ? search.trim() : "";
        boolean onlyActive = !includeInactive || Boolean.TRUE.equals(activeOnly);

        Page<Publisher> publishers;
        if (!keyword.isEmpty()) {
            publishers = onlyActive
                    ? publisherRepository.findByNameContainingIgnoreCaseAndActiveTrue(keyword, safePageable)
                    : publisherRepository.findByNameContainingIgnoreCase(keyword, safePageable);
        } else {
            publishers = onlyActive
                    ? publisherRepository.findByActiveTrue(safePageable)
                    : publisherRepository.findAll(safePageable);
        }

        return publishers.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public PublisherDtos.PublisherResponse getById(Long id, boolean includeInactive) {
        Publisher publisher = publisherRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà xuất bản với id: " + id));
        if (!includeInactive && !Boolean.TRUE.equals(publisher.getActive())) {
            throw new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà xuất bản với id: " + id);
        }
        return toResponse(publisher);
    }

    @Transactional(readOnly = true)
    public PublisherDtos.PublisherResponse getBySlug(String slug, boolean includeInactive) {
        Publisher publisher = publisherRepository.findBySlug(slug)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà xuất bản với slug: " + slug));
        if (!includeInactive && !Boolean.TRUE.equals(publisher.getActive())) {
            throw new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà xuất bản với slug: " + slug);
        }
        return toResponse(publisher);
    }

    @Transactional
    public PublisherDtos.PublisherResponse create(PublisherDtos.PublisherRequest req) {
        String slug = resolveSlug(req.slug(), req.name(), null);

        Publisher publisher = Publisher.builder()
                .name(req.name().trim())
                .slug(slug)
                .description(req.description())
                .logoUrl(req.logoUrl())
                .website(req.website())
                .foundedYear(req.foundedYear())
                .country(req.country())
                .active(req.active() != null ? req.active() : true)
                .build();

        return toResponse(publisherRepository.save(publisher));
    }

    @Transactional
    public PublisherDtos.PublisherResponse update(Long id, PublisherDtos.PublisherRequest req) {
        Publisher publisher = publisherRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà xuất bản với id: " + id));

        String slug = resolveSlug(req.slug(), req.name(), id);

        publisher.setName(req.name().trim());
        publisher.setSlug(slug);
        publisher.setDescription(req.description());
        publisher.setLogoUrl(req.logoUrl());
        publisher.setWebsite(req.website());
        publisher.setFoundedYear(req.foundedYear());
        publisher.setCountry(req.country());
        if (req.active() != null) {
            publisher.setActive(req.active());
        }

        return toResponse(publisher);
    }

    @Transactional
    public void delete(Long id) {
        Publisher publisher = publisherRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà xuất bản với id: " + id));
        publisherRepository.delete(publisher);
    }

    private Pageable sanitizePageable(Pageable pageable) {
        int pageSize = Math.min(Math.max(1, pageable.getPageSize()), 100);
        Sort sort = pageable.getSort().isSorted() ? pageable.getSort() : Sort.by(Sort.Direction.ASC, "name");
        return PageRequest.of(pageable.getPageNumber(), pageSize, sort);
    }

    private String resolveSlug(String explicitSlug, String name, Long currentId) {
        String base = (explicitSlug != null && !explicitSlug.isBlank()) ? explicitSlug : name;
        String slug = SlugUtils.toSlug(base);
        if (slug.isBlank()) {
            slug = "nxb-" + System.currentTimeMillis();
        }

        boolean exists = currentId == null
                ? publisherRepository.existsBySlugIgnoreCase(slug)
                : publisherRepository.existsBySlugIgnoreCaseAndIdNot(slug, currentId);

        if (exists) {
            slug = slug + "-" + System.currentTimeMillis() % 10000;
        }
        return slug;
    }

    public PublisherDtos.PublisherResponse toResponse(Publisher p) {
        return new PublisherDtos.PublisherResponse(
                p.getId(),
                p.getName(),
                p.getSlug(),
                p.getDescription(),
                p.getLogoUrl(),
                p.getWebsite(),
                p.getFoundedYear(),
                p.getCountry(),
                p.getActive(),
                p.getCreatedAt(),
                p.getUpdatedAt()
        );
    }
}
