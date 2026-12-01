package com.example.app.loan.entity;

import com.example.app.copy.entity.BookCopy;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "borrowing_items", uniqueConstraints = {
        @UniqueConstraint(name = "uq_borrowing_copy", columnNames = {"loan_id", "book_copy_id"})
})
public class LoanItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "loan_id", nullable = false)
    private Loan loan;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "book_copy_id", nullable = false)
    private BookCopy bookCopy;

    @Column(name = "returned_at")
    private Instant returnedAt;

    /** good | fair | poor | damaged | lost */
    @Column(name = "condition_on_return", length = 20)
    private String conditionOnReturn;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }
}
