package com.example.app.loan.repository;

import com.example.app.loan.entity.Loan;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface LoanRepository extends JpaRepository<Loan, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT l FROM Loan l WHERE l.id = :id")
    Optional<Loan> findByIdForUpdate(@Param("id") Long id);

    @EntityGraph(attributePaths = {"member", "member.user", "librarian", "items", "items.bookCopy", "items.bookCopy.book"})
    Optional<Loan> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"member", "member.user", "librarian", "items", "items.bookCopy", "items.bookCopy.book"})
    Optional<Loan> findByLoanCode(String loanCode);

    boolean existsByLoanCode(String loanCode);

    boolean existsByMemberId(Long memberId);

    @EntityGraph(attributePaths = {"member", "member.user", "librarian"})
    Page<Loan> findByMemberId(Long memberId, Pageable pageable);

    @EntityGraph(attributePaths = {"member", "member.user", "librarian"})
    Page<Loan> findByStatus(String status, Pageable pageable);

    @EntityGraph(attributePaths = {"member", "member.user", "librarian"})
    Page<Loan> findByMemberIdAndStatus(Long memberId, String status, Pageable pageable);

    @EntityGraph(attributePaths = {"member", "member.user", "librarian"})
    @Query("SELECT l FROM Loan l")
    Page<Loan> findAllWithSummary(Pageable pageable);

    /** Tìm các phiếu mượn đang active nhưng đã quá hạn trả */
    @Query("SELECT l FROM Loan l WHERE l.status = 'active' AND l.dueDate < :today")
    List<Loan> findOverdueActiveLoans(@Param("today") LocalDate today);

    /** Phân trang danh sách phiếu mượn quá hạn (đã đánh dấu overdue hoặc active nhưng quá hạn) */
    @EntityGraph(attributePaths = {"member", "member.user", "librarian", "items"})
    @Query("SELECT l FROM Loan l WHERE l.status = 'overdue' OR (l.status = 'active' AND l.dueDate < :today)")
    Page<Loan> findOverdueLoans(@Param("today") LocalDate today, Pageable pageable);

    /** Đếm số phiếu mượn ĐANG quá hạn (chưa trả xong) */
    @Query("SELECT COUNT(l) FROM Loan l WHERE l.returnDate IS NULL AND (l.status = 'overdue' OR (l.status = 'active' AND l.dueDate < :today))")
    long countCurrentlyOverdue(@Param("today") LocalDate today);

    /** Đếm số phiếu mượn đang hoạt động (chưa trả xong) */
    @Query("SELECT COUNT(l) FROM Loan l WHERE l.returnDate IS NULL AND l.status IN ('active', 'overdue')")
    long countActiveBorrowings();
}
