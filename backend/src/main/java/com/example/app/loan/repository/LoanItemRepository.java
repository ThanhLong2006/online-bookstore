package com.example.app.loan.repository;

import com.example.app.loan.entity.LoanItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LoanItemRepository extends JpaRepository<LoanItem, Long> {

    List<LoanItem> findByLoanId(Long loanId);

    /** Đếm số cuốn sách độc giả đang mượn và chưa trả */
    @Query("SELECT COUNT(li) FROM LoanItem li WHERE li.loan.member.id = :memberId AND li.returnedAt IS NULL")
    long countUnreturnedByMemberId(@Param("memberId") Long memberId);

    /** Kiểm tra một bản sao có đang được mượn (chưa trả) hay không */
    boolean existsByBookCopyIdAndReturnedAtIsNull(Long bookCopyId);

    /** Kiểm tra một bản sao đã từng có lịch sử mượn hay chưa */
    boolean existsByBookCopyId(Long bookCopyId);
}
