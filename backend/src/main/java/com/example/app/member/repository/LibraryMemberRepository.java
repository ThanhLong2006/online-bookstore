package com.example.app.member.repository;

import com.example.app.member.entity.LibraryMember;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface LibraryMemberRepository extends JpaRepository<LibraryMember, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM LibraryMember m WHERE m.id = :id")
    Optional<LibraryMember> findByIdForUpdate(@Param("id") Long id);

    @EntityGraph(attributePaths = {"user"})
    Optional<LibraryMember> findWithUserById(Long id);

    @EntityGraph(attributePaths = {"user"})
    Optional<LibraryMember> findByUserId(Long userId);

    @EntityGraph(attributePaths = {"user"})
    Optional<LibraryMember> findByCardNumber(String cardNumber);

    boolean existsByCardNumber(String cardNumber);

    boolean existsByUserId(Long userId);

    @Override
    @EntityGraph(attributePaths = {"user"})
    Page<LibraryMember> findAll(Pageable pageable);

    Page<LibraryMember> findByIsActive(Boolean isActive, Pageable pageable);

    /** Tìm thẻ hết hạn trước ngày X — dùng cho job thông báo gia hạn */
    @Query("SELECT m FROM LibraryMember m WHERE m.cardExpiryDate <= :expiryBefore AND m.isActive = TRUE")
    List<LibraryMember> findExpiringSoon(@Param("expiryBefore") LocalDate expiryBefore);

    /** Tìm kiếm theo mã thẻ, tên, email hoặc số điện thoại của độc giả */
    @EntityGraph(attributePaths = {"user"})
    @Query("SELECT m FROM LibraryMember m JOIN m.user u WHERE " +
           "LOWER(u.fullName) LIKE LOWER(CONCAT('%', CAST(:keyword AS string), '%')) OR " +
           "LOWER(u.email) LIKE LOWER(CONCAT('%', CAST(:keyword AS string), '%')) OR " +
           "LOWER(COALESCE(u.phone, '')) LIKE LOWER(CONCAT('%', CAST(:keyword AS string), '%')) OR " +
           "LOWER(m.cardNumber) LIKE LOWER(CONCAT('%', CAST(:keyword AS string), '%'))")
    Page<LibraryMember> search(@Param("keyword") String keyword, Pageable pageable);
}
