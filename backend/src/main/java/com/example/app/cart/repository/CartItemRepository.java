package com.example.app.cart.repository;

import com.example.app.cart.entity.CartItem;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    @EntityGraph(attributePaths = {"book", "book.publisher"})
    List<CartItem> findByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"book", "book.publisher"})
    List<CartItem> findBySessionIdOrderByCreatedAtDesc(String sessionId);

    Optional<CartItem> findByUserIdAndBookId(Long userId, Long bookId);

    Optional<CartItem> findBySessionIdAndBookId(String sessionId, Long bookId);

    @EntityGraph(attributePaths = {"book", "book.publisher"})
    Optional<CartItem> findByIdAndUserId(Long id, Long userId);

    @EntityGraph(attributePaths = {"book", "book.publisher"})
    Optional<CartItem> findByIdAndSessionId(Long id, String sessionId);

    @Modifying
    @Query("DELETE FROM CartItem c WHERE c.user.id = :userId")
    void deleteByUserId(@Param("userId") Long userId);

    @Modifying
    @Query("DELETE FROM CartItem c WHERE c.sessionId = :sessionId")
    void deleteBySessionId(@Param("sessionId") String sessionId);
}
