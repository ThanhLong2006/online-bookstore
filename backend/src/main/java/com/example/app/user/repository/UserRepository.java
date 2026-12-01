package com.example.app.user.repository;

import com.example.app.user.entity.Role;
import com.example.app.user.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);

    /**
     * Tìm kiếm user với bộ lọc: email, role, active.
     * Tất cả điều kiện đều nullable (nếu null thì bỏ qua).
     */
    @Query("""
            SELECT u FROM User u
            WHERE (:email IS NULL OR LOWER(u.email) LIKE LOWER(CONCAT('%', CAST(:email AS string), '%')))
              AND (:role IS NULL OR u.role = :role)
              AND (:active IS NULL OR u.active = :active)
            ORDER BY u.createdAt DESC
            """)
    Page<User> findWithFilters(
            @Param("email") String email,
            @Param("role") Role role,
            @Param("active") Boolean active,
            Pageable pageable
    );
}
