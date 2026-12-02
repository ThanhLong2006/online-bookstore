package com.example.app.book.service;

import com.example.app.author.dto.AuthorDtos.AuthorSummaryDto;
import com.example.app.author.entity.Author;
import com.example.app.author.repository.AuthorRepository;
import com.example.app.book.dto.BookDtos;
import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.book.repository.BookSpecification;
import com.example.app.category.entity.Category;
import com.example.app.category.repository.CategoryRepository;
import com.example.app.category.service.CategoryVisibility;
import com.example.app.common.exception.AppException;
import com.example.app.common.util.SlugUtils;
import com.example.app.copy.repository.BookCopyRepository;
import com.example.app.publisher.entity.Publisher;
import com.example.app.publisher.repository.PublisherRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
@RequiredArgsConstructor
public class BookService {
    private final BookRepository bookRepository;
    private final PublisherRepository publisherRepository;
    private final AuthorRepository authorRepository;
    private final CategoryRepository categoryRepository;
    private final BookCopyRepository bookCopyRepository;

    @Transactional(readOnly = true)
    public Page<BookDtos.BookSummaryResponse> list(
            String keyword,
            Long categoryId,
            Long authorId,
            Long publisherId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String status,
            Boolean isFeatured,
            Boolean isBestseller,
            Boolean isNew,
            Pageable pageable,
            boolean includeUnpublished
    ) {
        Pageable safePageable = sanitizePageable(pageable);
        Specification<Book> spec = BookSpecification.filter(
                keyword, categoryId, authorId, publisherId,
                minPrice, maxPrice, includeUnpublished ? status : "published",
                isFeatured, isBestseller, isNew
        );

        Page<Book> books = bookRepository.findAll(spec, safePageable);
        Map<Long, int[]> statsMap = fetchCopyStatsMap(
                books.getContent().stream().map(Book::getId).toList()
        );
        return books.map(b -> {
            int[] stats = statsMap.getOrDefault(b.getId(), new int[]{0, 0});
            return toSummaryResponse(b, stats[0], stats[1], includeUnpublished);
        });
    }

    @Transactional
    public BookDtos.BookDetailResponse getById(Long id, boolean includeUnpublished) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với id: " + id));
        if (!includeUnpublished && !isPublished(book)) {
            throw new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với id: " + id);
        }
        book.setViewCount(book.getViewCount() == null ? 1 : book.getViewCount() + 1);
        int[] stats = fetchCopyStatsMap(List.of(book.getId())).getOrDefault(book.getId(), new int[]{0, 0});
        return toDetailResponse(book, stats[0], stats[1], includeUnpublished);
    }

    @Transactional
    public BookDtos.BookDetailResponse getBySlug(String slug, boolean includeUnpublished) {
        Book book = bookRepository.findBySlug(slug)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với slug: " + slug));
        if (!includeUnpublished && !isPublished(book)) {
            throw new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với slug: " + slug);
        }
        book.setViewCount(book.getViewCount() == null ? 1 : book.getViewCount() + 1);
        int[] stats = fetchCopyStatsMap(List.of(book.getId())).getOrDefault(book.getId(), new int[]{0, 0});
        return toDetailResponse(book, stats[0], stats[1], includeUnpublished);
    }

    @Transactional
    public BookDtos.BookDetailResponse create(BookDtos.BookRequest req) {
        validatePricing(req.price(), req.salePrice());

        String slug = resolveSlug(req.slug(), req.title(), null);
        validateIsbn(req.isbn(), null);

        Publisher publisher = null;
        if (req.publisherId() != null) {
            publisher = publisherRepository.findById(req.publisherId())
                    .orElseThrow(() -> new AppException(HttpStatus.BAD_REQUEST, "Nhà xuất bản không tồn tại: " + req.publisherId()));
        }

        Set<Author> authors = resolveAuthors(req.authorIds());
        Set<Category> categories = resolveCategories(req.categoryIds());
        Short discountPercent = calculateDiscount(req.price(), req.salePrice());

        Book book = Book.builder()
                .title(req.title().trim())
                .slug(slug)
                .subtitle(req.subtitle())
                .isbn(req.isbn())
                .isbn13(req.isbn13())
                .description(req.description())
                .shortDescription(req.shortDescription())
                .price(req.price())
                .salePrice(req.salePrice())
                .discountPercent(discountPercent)
                .stock(req.stock())
                .pageCount(req.pageCount())
                .publishDate(req.publishDate())
                .language(req.language() != null ? req.language() : "Tiếng Việt")
                .format(req.format() != null ? req.format() : "Bìa mềm")
                .weight(req.weight())
                .dimensions(req.dimensions())
                .publisher(publisher)
                .coverImage(req.coverImage())
                .images(req.images() != null ? new ArrayList<>(req.images()) : new ArrayList<>())
                .isFeatured(req.isFeatured() != null ? req.isFeatured() : false)
                .isNew(req.isNew() != null ? req.isNew() : false)
                .isBestseller(req.isBestseller() != null ? req.isBestseller() : false)
                .status(req.status() != null ? req.status() : "draft")
                .authors(authors)
                .categories(categories)
                .build();

        return toDetailResponse(bookRepository.save(book));
    }

    @Transactional
    public BookDtos.BookDetailResponse update(Long id, BookDtos.BookRequest req) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với id: " + id));

        validatePricing(req.price(), req.salePrice());
        String slug = resolveSlug(req.slug(), req.title(), id);
        validateIsbn(req.isbn(), id);

        Publisher publisher = null;
        if (req.publisherId() != null) {
            publisher = publisherRepository.findById(req.publisherId())
                    .orElseThrow(() -> new AppException(HttpStatus.BAD_REQUEST, "Nhà xuất bản không tồn tại: " + req.publisherId()));
        }

        Set<Author> authors = resolveAuthors(req.authorIds());
        Set<Category> categories = resolveCategories(req.categoryIds());
        Short discountPercent = calculateDiscount(req.price(), req.salePrice());

        book.setTitle(req.title().trim());
        book.setSlug(slug);
        book.setSubtitle(req.subtitle());
        book.setIsbn(req.isbn());
        book.setIsbn13(req.isbn13());
        book.setDescription(req.description());
        book.setShortDescription(req.shortDescription());
        book.setPrice(req.price());
        book.setSalePrice(req.salePrice());
        book.setDiscountPercent(discountPercent);
        book.setStock(req.stock());
        book.setPageCount(req.pageCount());
        book.setPublishDate(req.publishDate());
        if (req.language() != null) book.setLanguage(req.language());
        if (req.format() != null) book.setFormat(req.format());
        book.setWeight(req.weight());
        book.setDimensions(req.dimensions());
        book.setPublisher(publisher);
        book.setCoverImage(req.coverImage());
        if (req.images() != null) {
            book.setImages(new ArrayList<>(req.images()));
        }
        if (req.isFeatured() != null) book.setIsFeatured(req.isFeatured());
        if (req.isNew() != null) book.setIsNew(req.isNew());
        if (req.isBestseller() != null) book.setIsBestseller(req.isBestseller());
        if (req.status() != null) book.setStatus(req.status());
        book.setAuthors(authors);
        book.setCategories(categories);

        return toDetailResponse(book);
    }

    @Transactional
    public void delete(Long id) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với id: " + id));
        bookRepository.delete(book);
    }

    private void validatePricing(BigDecimal price, BigDecimal salePrice) {
        if (salePrice != null && salePrice.compareTo(price) > 0) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Giá khuyến mãi không được lớn hơn giá gốc");
        }
    }

    private void validateIsbn(String isbn, Long currentId) {
        if (isbn != null && !isbn.isBlank()) {
            boolean exists = currentId == null
                    ? bookRepository.existsByIsbn(isbn.trim())
                    : bookRepository.existsByIsbnAndIdNot(isbn.trim(), currentId);
            if (exists) {
                throw new AppException(HttpStatus.CONFLICT, "Mã ISBN đã tồn tại: " + isbn);
            }
        }
    }

    private Short calculateDiscount(BigDecimal price, BigDecimal salePrice) {
        if (salePrice == null || price == null || price.compareTo(BigDecimal.ZERO) <= 0) {
            return 0;
        }
        BigDecimal diff = price.subtract(salePrice);
        if (diff.compareTo(BigDecimal.ZERO) <= 0) {
            return 0;
        }
        return diff.multiply(BigDecimal.valueOf(100))
                .divide(price, 0, RoundingMode.HALF_UP)
                .shortValue();
    }

    private Set<Author> resolveAuthors(Set<Long> authorIds) {
        if (authorIds == null || authorIds.isEmpty()) {
            return new HashSet<>();
        }
        List<Author> found = authorRepository.findAllById(authorIds);
        if (found.size() != authorIds.size()) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Một hoặc nhiều tác giả không tồn tại");
        }
        return new HashSet<>(found);
    }

    private Set<Category> resolveCategories(Set<Long> categoryIds) {
        if (categoryIds == null || categoryIds.isEmpty()) {
            return new HashSet<>();
        }
        List<Category> found = categoryRepository.findAllById(categoryIds);
        if (found.size() != categoryIds.size()) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Một hoặc nhiều danh mục không tồn tại");
        }
        return new HashSet<>(found);
    }

    private Pageable sanitizePageable(Pageable pageable) {
        int pageSize = Math.min(Math.max(1, pageable.getPageSize()), 100);
        Sort sort = pageable.getSort().isSorted() ? pageable.getSort() : Sort.by(Sort.Direction.DESC, "createdAt");
        return PageRequest.of(pageable.getPageNumber(), pageSize, sort);
    }

    private String resolveSlug(String explicitSlug, String title, Long currentId) {
        String base = (explicitSlug != null && !explicitSlug.isBlank()) ? explicitSlug : title;
        String slug = SlugUtils.toSlug(base);
        if (slug.isBlank()) {
            slug = "sach-" + System.currentTimeMillis();
        }

        boolean exists = currentId == null
                ? bookRepository.existsBySlugIgnoreCase(slug)
                : bookRepository.existsBySlugIgnoreCaseAndIdNot(slug, currentId);

        if (exists) {
            slug = slug + "-" + System.currentTimeMillis() % 10000;
        }
        return slug;
    }

    private Map<Long, int[]> fetchCopyStatsMap(List<Long> bookIds) {
        if (bookIds == null || bookIds.isEmpty()) {
            return Map.of();
        }
        List<BookCopyRepository.BookCopyStats> rows = bookCopyRepository.countCopyStatsByBookIds(bookIds);
        if (rows == null || rows.isEmpty()) {
            return Map.of();
        }
        Map<Long, int[]> map = new HashMap<>(rows.size());
        for (BookCopyRepository.BookCopyStats row : rows) {
            map.put(row.getBookId(), new int[]{
                    Math.toIntExact(row.getTotalCopies()),
                    Math.toIntExact(row.getAvailableCopies())
            });
        }
        return map;
    }

    public BookDtos.BookSummaryResponse toSummaryResponse(Book b) {
        int[] stats = b.getId() != null
                ? fetchCopyStatsMap(List.of(b.getId())).getOrDefault(b.getId(), new int[]{0, 0})
                : new int[]{0, 0};
        return toSummaryResponse(b, stats[0], stats[1]);
    }

    public BookDtos.BookSummaryResponse toSummaryResponse(Book b, int totalCopies, int availableCopies) {
        return toSummaryResponse(b, totalCopies, availableCopies, true);
    }

    private BookDtos.BookSummaryResponse toSummaryResponse(
            Book b, int totalCopies, int availableCopies, boolean includeInactiveRelations) {
        List<AuthorSummaryDto> authorDtos = b.getAuthors() != null
                ? b.getAuthors().stream()
                .filter(a -> includeInactiveRelations || Boolean.TRUE.equals(a.getActive()))
                .map(a -> new AuthorSummaryDto(a.getId(), a.getFullName(), a.getSlug(), a.getPhotoUrl()))
                .toList()
                : List.of();

        List<BookDtos.CategorySummaryDto> categoryDtos = b.getCategories() != null
                ? b.getCategories().stream()
                .filter(c -> includeInactiveRelations || CategoryVisibility.isPubliclyVisible(c))
                .map(c -> new BookDtos.CategorySummaryDto(c.getId(), c.getName(), c.getSlug()))
                .toList()
                : List.of();

        return new BookDtos.BookSummaryResponse(
                b.getId(),
                b.getTitle(),
                b.getSlug(),
                b.getSubtitle(),
                b.getShortDescription(),
                b.getPrice(),
                b.getSalePrice(),
                b.getDiscountPercent(),
                b.getStock(),
                totalCopies,
                availableCopies,
                b.getCoverImage(),
                b.getRatingAvg(),
                b.getRatingCount(),
                b.getSoldCount(),
                b.getViewCount(),
                b.getIsFeatured(),
                b.getIsNew(),
                b.getIsBestseller(),
                b.getStatus(),
                b.getPublisher() != null
                        && (includeInactiveRelations || Boolean.TRUE.equals(b.getPublisher().getActive()))
                        ? b.getPublisher().getId() : null,
                b.getPublisher() != null
                        && (includeInactiveRelations || Boolean.TRUE.equals(b.getPublisher().getActive()))
                        ? b.getPublisher().getName() : null,
                authorDtos,
                categoryDtos,
                b.getCreatedAt()
        );
    }

    public BookDtos.BookDetailResponse toDetailResponse(Book b) {
        int[] stats = b.getId() != null
                ? fetchCopyStatsMap(List.of(b.getId())).getOrDefault(b.getId(), new int[]{0, 0})
                : new int[]{0, 0};
        return toDetailResponse(b, stats[0], stats[1]);
    }

    public BookDtos.BookDetailResponse toDetailResponse(Book b, int totalCopies, int availableCopies) {
        return toDetailResponse(b, totalCopies, availableCopies, true);
    }

    private BookDtos.BookDetailResponse toDetailResponse(
            Book b, int totalCopies, int availableCopies, boolean includeInactiveRelations) {
        List<AuthorSummaryDto> authorDtos = b.getAuthors() != null
                ? b.getAuthors().stream()
                .filter(a -> includeInactiveRelations || Boolean.TRUE.equals(a.getActive()))
                .map(a -> new AuthorSummaryDto(a.getId(), a.getFullName(), a.getSlug(), a.getPhotoUrl()))
                .toList()
                : List.of();

        List<BookDtos.CategorySummaryDto> categoryDtos = b.getCategories() != null
                ? b.getCategories().stream()
                .filter(c -> includeInactiveRelations || CategoryVisibility.isPubliclyVisible(c))
                .map(c -> new BookDtos.CategorySummaryDto(c.getId(), c.getName(), c.getSlug()))
                .toList()
                : List.of();

        BookDtos.PublisherSummaryDto publisherDto = b.getPublisher() != null
                && (includeInactiveRelations || Boolean.TRUE.equals(b.getPublisher().getActive()))
                ? new BookDtos.PublisherSummaryDto(b.getPublisher().getId(), b.getPublisher().getName(), b.getPublisher().getSlug())
                : null;

        return new BookDtos.BookDetailResponse(
                b.getId(),
                b.getIsbn(),
                b.getIsbn13(),
                b.getTitle(),
                b.getSlug(),
                b.getSubtitle(),
                b.getDescription(),
                b.getShortDescription(),
                b.getPrice(),
                b.getSalePrice(),
                b.getDiscountPercent(),
                b.getStock(),
                totalCopies,
                availableCopies,
                b.getPageCount(),
                b.getPublishDate(),
                b.getLanguage(),
                b.getFormat(),
                b.getWeight(),
                b.getDimensions(),
                publisherDto,
                b.getCoverImage(),
                b.getImages(),
                b.getRatingAvg(),
                b.getRatingCount(),
                b.getSoldCount(),
                b.getViewCount(),
                b.getIsFeatured(),
                b.getIsNew(),
                b.getIsBestseller(),
                b.getStatus(),
                authorDtos,
                categoryDtos,
                b.getCreatedAt(),
                b.getUpdatedAt()
        );
    }

    private boolean isPublished(Book book) {
        return "published".equalsIgnoreCase(book.getStatus());
    }
}
