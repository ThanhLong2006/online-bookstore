package com.example.app.fine.repository;

import com.example.app.fine.entity.Fine;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.Optional;

@Repository
public interface FineRepository extends JpaRepository<Fine, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT f FROM Fine f WHERE f.id = :id")
    Optional<Fine> findByIdForUpdate(@Param("id") Long id);

    @EntityGraph(attributePaths = {"member", "member.user", "loanItem", "loanItem.loan", "loanItem.bookCopy", "loanItem.bookCopy.book", "paidBy"})
    Optional<Fine> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"member", "member.user", "loanItem", "loanItem.loan", "loanItem.bookCopy", "loanItem.bookCopy.book"})
    Page<Fine> findByMemberId(Long memberId, Pageable pageable);

    @EntityGraph(attributePaths = {"member", "member.user", "loanItem", "loanItem.loan", "loanItem.bookCopy", "loanItem.bookCopy.book"})
    Page<Fine> findByPaid(Boolean paid, Pageable pageable);

    @EntityGraph(attributePaths = {"member", "member.user", "loanItem", "loanItem.loan", "loanItem.bookCopy", "loanItem.bookCopy.book"})
    Page<Fine> findByMemberIdAndPaid(Long memberId, Boolean paid, Pageable pageable);

    @EntityGraph(attributePaths = {"member", "member.user", "loanItem", "loanItem.loan", "loanItem.bookCopy", "loanItem.bookCopy.book"})
    @Query("SELECT f FROM Fine f")
    Page<Fine> findAllWithDetails(Pageable pageable);

    boolean existsByMemberIdAndPaidFalse(Long memberId);

    boolean existsByLoanItemIdAndReason(Long loanItemId, String reason);

    @Query("SELECT COALESCE(SUM(f.amount), 0) FROM Fine f WHERE f.member.id = :memberId AND f.paid = FALSE")
    BigDecimal sumUnpaidAmountByMemberId(@Param("memberId") Long memberId);

    @Query("SELECT COALESCE(SUM(f.amount), 0) FROM Fine f WHERE f.paid = FALSE")
    BigDecimal sumAllUnpaidAmount();

    @Query("SELECT COALESCE(SUM(f.amount), 0) FROM Fine f WHERE f.paid = TRUE")
    BigDecimal sumAllPaidAmount();
}
