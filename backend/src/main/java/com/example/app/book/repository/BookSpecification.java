package com.example.app.book.repository;

import com.example.app.author.entity.Author;
import com.example.app.book.entity.Book;
import com.example.app.category.entity.Category;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class BookSpecification {

    public static Specification<Book> filter(
            String keyword,
            Long categoryId,
            Long authorId,
            Long publisherId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String status,
            Boolean isFeatured,
            Boolean isBestseller,
            Boolean isNew
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (query != null) {
                query.distinct(true);
            }

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                Predicate titlePred = cb.like(cb.lower(root.get("title")), pattern);
                Predicate subtitlePred = cb.like(cb.lower(root.get("subtitle")), pattern);
                Predicate isbnPred = cb.like(root.get("isbn"), pattern);
                Predicate isbn13Pred = cb.like(root.get("isbn13"), pattern);
                predicates.add(cb.or(titlePred, subtitlePred, isbnPred, isbn13Pred));
            }

            if (categoryId != null) {
                Join<Book, Category> categoryJoin = root.join("categories");
                predicates.add(cb.equal(categoryJoin.get("id"), categoryId));
            }

            if (authorId != null) {
                Join<Book, Author> authorJoin = root.join("authors");
                predicates.add(cb.equal(authorJoin.get("id"), authorId));
            }

            if (publisherId != null) {
                predicates.add(cb.equal(root.get("publisher").get("id"), publisherId));
            }

            if (minPrice != null) {
                // If salePrice exists, filter by COALESCE(salePrice, price)
                predicates.add(cb.greaterThanOrEqualTo(
                        cb.coalesce(root.get("salePrice"), root.get("price")), minPrice));
            }

            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(
                        cb.coalesce(root.get("salePrice"), root.get("price")), maxPrice));
            }

            if (status != null && !status.isBlank()) {
                predicates.add(cb.equal(root.get("status"), status.trim()));
            }

            if (isFeatured != null) {
                predicates.add(cb.equal(root.get("isFeatured"), isFeatured));
            }

            if (isBestseller != null) {
                predicates.add(cb.equal(root.get("isBestseller"), isBestseller));
            }

            if (isNew != null) {
                predicates.add(cb.equal(root.get("isNew"), isNew));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
