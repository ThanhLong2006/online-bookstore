package com.example.app.fine.entity;

import com.example.app.loan.entity.LoanItem;
import com.example.app.member.entity.LibraryMember;
import com.example.app.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "fines")
public class Fine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "loan_item_id", nullable = false)
    private LoanItem loanItem;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "member_id", nullable = false)
    private LibraryMember member;

    /** overdue | damaged | lost */
    @Column(nullable = false, length = 50)
    @Builder.Default
    private String reason = "overdue";

    @Column(nullable = false, precision = 12, scale = 0)
    private BigDecimal amount;

    @Column(name = "days_overdue")
    @Builder.Default
    private Integer daysOverdue = 0;

    @Column(nullable = false)
    @Builder.Default
    private Boolean paid = false;

    @Column(name = "paid_at")
    private Instant paidAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paid_by")
    private User paidBy;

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
        if (reason == null) reason = "overdue";
        if (daysOverdue == null) daysOverdue = 0;
        if (paid == null) paid = false;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
