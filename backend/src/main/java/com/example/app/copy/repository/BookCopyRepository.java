package com.example.app.copy.repository;

import com.example.app.copy.entity.BookCopy;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BookCopyRepository extends JpaRepository<BookCopy, Long> {

    Optional<BookCopy> findByBarcode(String barcode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT bc FROM BookCopy bc WHERE bc.id = :id")
    Optional<BookCopy> findByIdForUpdate(@Param("id") Long id);

    boolean existsByBarcode(String barcode);

    boolean existsByBarcodeIn(List<String> barcodes);

    /** Lấy tất cả bản sao của 1 cuốn sách */
    @Query("SELECT bc FROM BookCopy bc JOIN FETCH bc.book WHERE bc.book.id = :bookId")
    List<BookCopy> findByBookId(@Param("bookId") Long bookId);

    /** Lấy bản sao có thể mượn của 1 cuốn sách */
    @Query("SELECT bc FROM BookCopy bc JOIN FETCH bc.book WHERE bc.book.id = :bookId AND bc.isAvailable = TRUE")
    List<BookCopy> findAvailableByBookId(@Param("bookId") Long bookId);

    /** Phân trang bản sao theo bookId */
    @EntityGraph(attributePaths = {"book"})
    Page<BookCopy> findByBookId(Long bookId, Pageable pageable);

    /** Tìm kiếm & lọc bản sao phân trang (tránh N+1) */
    @EntityGraph(attributePaths = {"book"})
    @Query("SELECT bc FROM BookCopy bc JOIN bc.book b WHERE " +
           "(:bookId IS NULL OR b.id = :bookId) AND " +
           "(:status IS NULL OR bc.status = :status) AND " +
           "(:keyword IS NULL OR LOWER(bc.barcode) LIKE LOWER(CONCAT('%', CAST(:keyword AS string), '%')) " +
           "OR LOWER(COALESCE(bc.shelfLocation, '')) LIKE LOWER(CONCAT('%', CAST(:keyword AS string), '%')) " +
           "OR LOWER(b.title) LIKE LOWER(CONCAT('%', CAST(:keyword AS string), '%')))")
    Page<BookCopy> searchCopies(
            @Param("bookId") Long bookId,
            @Param("status") String status,
            @Param("keyword") String keyword,
            Pageable pageable);

    /** Đếm số bản sao khả dụng theo bookId */
    int countByBookIdAndIsAvailableTrue(Long bookId);

    /** Đếm tổng số bản sao theo bookId */
    int countByBookId(Long bookId);

    interface BookCopyStats {
        Long getBookId();
        long getTotalCopies();
        long getAvailableCopies();
    }

    /** Đếm tổng số bản sao và bản sao khả dụng theo danh sách bookId trong 1 query (tránh N+1) */
    @Query("""
           SELECT bc.book.id AS bookId,
                  COUNT(bc.id) AS totalCopies,
                  COALESCE(SUM(CASE WHEN bc.isAvailable = TRUE AND bc.status = 'AVAILABLE' THEN 1 ELSE 0 END), 0) AS availableCopies
           FROM BookCopy bc
           WHERE bc.book.id IN :bookIds
           GROUP BY bc.book.id
           """)
    List<BookCopyStats> countCopyStatsByBookIds(@Param("bookIds") List<Long> bookIds);

    /** Đếm tổng số bản sao đang có thể cho mượn */
    @Query("SELECT COUNT(bc) FROM BookCopy bc WHERE bc.isAvailable = TRUE AND bc.status = 'AVAILABLE'")
    long countAllAvailableCopies();

    /** Đếm tổng số bản sao đang được mượn */
    @Query("SELECT COUNT(bc) FROM BookCopy bc WHERE bc.status = 'BORROWED'")
    long countAllBorrowedCopies();
}
