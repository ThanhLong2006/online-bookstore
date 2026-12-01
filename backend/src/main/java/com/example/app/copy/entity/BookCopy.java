package com.example.app.copy.entity;

import com.example.app.book.entity.Book;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.time.LocalDate;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "book_copies")
public class BookCopy {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "book_id", nullable = false)
    private Book book;

    /** Mã vạch dán trên sách vật lý */
    @Column(nullable = false, unique = true, length = 50)
    private String barcode;

    /** Tình trạng vật lý: new | good | fair | poor | damaged | lost */
    @Column(nullable = false, length = 20)
    @Builder.Default
    private String condition = "good";

    /** Trạng thái lưu thông: AVAILABLE | BORROWED | LOST | DAMAGED | MAINTENANCE */
    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "AVAILABLE";

    /** Vị trí kệ sách, vd: A1-05 */
    @Column(name = "shelf_location", length = 50)
    private String shelfLocation;

    /** TRUE = sẵn sàng cho mượn */
    @Column(name = "is_available", nullable = false)
    @Builder.Default
    private Boolean isAvailable = true;

    @Column(name = "acquired_date")
    private LocalDate acquiredDate;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
        if (condition == null) condition = "good";
        if (status == null) status = "AVAILABLE";
        if (isAvailable == null) isAvailable = "AVAILABLE".equals(status);
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
