package com.example.app.book.repository;

import com.example.app.author.entity.Author;
import com.example.app.author.repository.AuthorRepository;
import com.example.app.book.entity.Book;
import com.example.app.category.entity.Category;
import com.example.app.category.repository.CategoryRepository;
import com.example.app.publisher.entity.Publisher;
import com.example.app.publisher.repository.PublisherRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
class BookRepositoryTest {

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private AuthorRepository authorRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private PublisherRepository publisherRepository;

    @Test
    @DisplayName("Lưu và tìm kiếm sách bằng Specification phân trang tại tầng database")
    void testSaveAndSearchBooks() {
        Publisher publisher = publisherRepository.save(
                Publisher.builder().name("NXB Tre").slug("nxb-tre").build()
        );

        Author author = authorRepository.save(
                Author.builder().fullName("Nguyen Nhat Anh").slug("nguyen-nhat-anh").build()
        );

        Category category = categoryRepository.save(
                Category.builder().name("Van hoc").slug("van-hoc").build()
        );

        Book book1 = Book.builder()
                .title("Cho Toi Xin Mot Ve Di Tuoi Tho")
                .slug("cho-toi-xin-mot-ve-di-tuoi-tho")
                .price(new BigDecimal("85000"))
                .salePrice(new BigDecimal("75000"))
                .stock(100)
                .status("published")
                .publisher(publisher)
                .authors(new HashSet<>(Set.of(author)))
                .categories(new HashSet<>(Set.of(category)))
                .build();

        Book book2 = Book.builder()
                .title("Kinh Te Hoc Hai Huoc")
                .slug("kinh-te-hoc-hai-huoc")
                .price(new BigDecimal("150000"))
                .stock(50)
                .status("published")
                .publisher(publisher)
                .build();

        bookRepository.save(book1);
        bookRepository.save(book2);

        // 1. Search by keyword "Tuoi Tho"
        Specification<Book> specKeyword = BookSpecification.filter(
                "Tuoi Tho", null, null, null, null, null, "published", null, null, null
        );
        Page<Book> resultKeyword = bookRepository.findAll(specKeyword, PageRequest.of(0, 10));
        assertThat(resultKeyword.getTotalElements()).isEqualTo(1);
        assertThat(resultKeyword.getContent().get(0).getTitle()).contains("Tuoi Tho");

        // 2. Filter by category
        Specification<Book> specCategory = BookSpecification.filter(
                null, category.getId(), null, null, null, null, "published", null, null, null
        );
        Page<Book> resultCategory = bookRepository.findAll(specCategory, PageRequest.of(0, 10));
        assertThat(resultCategory.getTotalElements()).isEqualTo(1);
        assertThat(resultCategory.getContent().get(0).getSlug()).isEqualTo("cho-toi-xin-mot-ve-di-tuoi-tho");

        // 3. Filter by price range (70000 -> 90000)
        Specification<Book> specPrice = BookSpecification.filter(
                null, null, null, null,
                new BigDecimal("70000"), new BigDecimal("90000"),
                "published", null, null, null
        );
        Page<Book> resultPrice = bookRepository.findAll(specPrice, PageRequest.of(0, 10));
        assertThat(resultPrice.getTotalElements()).isEqualTo(1);
        assertThat(resultPrice.getContent().get(0).getTitle()).contains("Tuoi Tho");
    }
}
