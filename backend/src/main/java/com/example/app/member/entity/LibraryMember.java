package com.example.app.member.entity;

import com.example.app.user.entity.User;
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
@Table(name = "readers")
public class LibraryMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Liên kết 1-1 với User */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    /** Mã số thẻ thư viện, vd: TV-2024-0001 */
    @Column(name = "card_number", nullable = false, unique = true, length = 20)
    private String cardNumber;

    /** Ngày hết hạn thẻ */
    @Column(name = "card_expiry_date", nullable = false)
    private LocalDate cardExpiryDate;

    /** Số sách mượn tối đa đồng thời */
    @Column(name = "max_borrow_limit", nullable = false)
    @Builder.Default
    private Short maxBorrowLimit = 5;

    /** Tổng số lần mượn tích lũy */
    @Column(name = "total_borrowed", nullable = false)
    @Builder.Default
    private Integer totalBorrowed = 0;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
        if (maxBorrowLimit == null) maxBorrowLimit = 5;
        if (totalBorrowed == null) totalBorrowed = 0;
        if (isActive == null) isActive = true;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
