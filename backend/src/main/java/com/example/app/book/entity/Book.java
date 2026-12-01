package com.example.app.book.entity;

import com.example.app.author.entity.Author;
import com.example.app.category.entity.Category;
import com.example.app.common.converter.StringListJsonConverter;
import com.example.app.publisher.entity.Publisher;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "books")
public class Book {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 20, unique = true)
    private String isbn;

    @Column(length = 20, unique = true)
    private String isbn13;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, unique = true, length = 300)
    private String slug;

    @Column(length = 255)
    private String subtitle;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "short_description", length = 500)
    private String shortDescription;

    @Column(nullable = false, precision = 12, scale = 0)
    private BigDecimal price;

    @Column(name = "sale_price", precision = 12, scale = 0)
    private BigDecimal salePrice;

    @Column(name = "discount_percent")
    @Builder.Default
    private Short discountPercent = 0;

    @Column(nullable = false)
    @Builder.Default
    private Integer stock = 0;

    @Column(name = "total_copies")
    @Builder.Default
    private Integer totalCopies = 0;

    @Column(name = "available_copies")
    @Builder.Default
    private Integer availableCopies = 0;

    @Column(name = "page_count")
    private Short pageCount;

    @Column(name = "publish_date")
    private LocalDate publishDate;

    @Column(length = 50)
    @Builder.Default
    private String language = "Tiếng Việt";

    @Column(length = 50)
    @Builder.Default
    private String format = "Bìa mềm";

    @Column(precision = 6, scale = 2)
    private BigDecimal weight;

    @Column(length = 50)
    private String dimensions;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "publisher_id")
    private Publisher publisher;

    @Column(name = "cover_image", length = 255)
    private String coverImage;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "images")
    @Builder.Default
    private List<String> images = new ArrayList<>();

    @Column(name = "rating_avg", precision = 3, scale = 1)
    @Builder.Default
    private BigDecimal ratingAvg = BigDecimal.ZERO;

    @Column(name = "rating_count")
    @Builder.Default
    private Integer ratingCount = 0;

    @Column(name = "view_count")
    @Builder.Default
    private Integer viewCount = 0;

    @Column(name = "sold_count")
    @Builder.Default
    private Integer soldCount = 0;

    @Column(name = "is_featured")
    @Builder.Default
    private Boolean isFeatured = false;

    @Column(name = "is_new")
    @Builder.Default
    private Boolean isNew = false;

    @Column(name = "is_bestseller")
    @Builder.Default
    private Boolean isBestseller = false;

    @Column(length = 30)
    @Builder.Default
    private String status = "draft";

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "book_authors",
            joinColumns = @JoinColumn(name = "book_id"),
            inverseJoinColumns = @JoinColumn(name = "author_id")
    )
    @Builder.Default
    private Set<Author> authors = new HashSet<>();

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "book_categories",
            joinColumns = @JoinColumn(name = "book_id"),
            inverseJoinColumns = @JoinColumn(name = "category_id")
    )
    @Builder.Default
    private Set<Category> categories = new HashSet<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
        if (discountPercent == null) discountPercent = 0;
        if (stock == null) stock = 0;
        if (totalCopies == null) totalCopies = 0;
        if (availableCopies == null) availableCopies = 0;
        if (language == null) language = "Tiếng Việt";
        if (format == null) format = "Bìa mềm";
        if (images == null) images = new ArrayList<>();
        if (ratingAvg == null) ratingAvg = BigDecimal.ZERO;
        if (ratingCount == null) ratingCount = 0;
        if (viewCount == null) viewCount = 0;
        if (soldCount == null) soldCount = 0;
        if (isFeatured == null) isFeatured = false;
        if (isNew == null) isNew = false;
        if (isBestseller == null) isBestseller = false;
        if (status == null) status = "draft";
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
