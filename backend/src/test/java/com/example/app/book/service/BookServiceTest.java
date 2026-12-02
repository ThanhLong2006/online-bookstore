package com.example.app.book.service;

import com.example.app.author.entity.Author;
import com.example.app.author.repository.AuthorRepository;
import com.example.app.book.dto.BookDtos;
import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.category.entity.Category;
import com.example.app.category.repository.CategoryRepository;
import com.example.app.common.exception.AppException;
import com.example.app.copy.repository.BookCopyRepository;
import com.example.app.publisher.entity.Publisher;
import com.example.app.publisher.repository.PublisherRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookServiceTest {

    @Mock
    private BookRepository bookRepository;
    @Mock
    private PublisherRepository publisherRepository;
    @Mock
    private AuthorRepository authorRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private BookCopyRepository bookCopyRepository;

    @InjectMocks
    private BookService bookService;

    private Book sampleBook;
    private Publisher samplePublisher;
    private Author sampleAuthor;
    private Category sampleCategory;

    @BeforeEach
    void setUp() {
        samplePublisher = Publisher.builder().id(1L).name("NXB Tre").slug("nxb-tre").build();
        sampleAuthor = Author.builder().id(1L).fullName("Nguyen Nhat Anh").slug("nguyen-nhat-anh").build();
        sampleCategory = Category.builder().id(1L).name("Van hoc").slug("van-hoc").build();

        sampleBook = Book.builder()
                .id(100L)
                .title("Mat Biec")
                .slug("mat-biec")
                .price(new BigDecimal("110000"))
                .salePrice(new BigDecimal("95000"))
                .discountPercent((short) 14)
                .stock(50)
                .status("published")
                .publisher(samplePublisher)
                .authors(new HashSet<>(Set.of(sampleAuthor)))
                .categories(new HashSet<>(Set.of(sampleCategory)))
                .viewCount(10)
                .ratingAvg(new BigDecimal("4.8"))
                .ratingCount(25)
                .soldCount(100)
                .build();
    }

    @Test
    @DisplayName("list() - Lấy danh sách sách có phân trang và filter")
    void testListBooksWithPagination() {
        Page<Book> bookPage = new PageImpl<>(List.of(sampleBook), PageRequest.of(0, 10), 1);
        when(bookRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(bookPage);

        Page<BookDtos.BookSummaryResponse> result = bookService.list(
                "Mat Biec", null, null, null, null, null, "published",
                null, null, null, PageRequest.of(0, 10), false
        );

        assertThat(result).isNotNull();
        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().get(0).title()).isEqualTo("Mat Biec");
        assertThat(result.getContent().get(0).price()).isEqualByComparingTo("110000");
    }

    @Test
    @DisplayName("getById() - Tìm thấy sách và tăng view count")
    void testGetByIdFound() {
        when(bookRepository.findById(100L)).thenReturn(Optional.of(sampleBook));

        BookDtos.BookDetailResponse detail = bookService.getById(100L, false);

        assertThat(detail).isNotNull();
        assertThat(detail.id()).isEqualTo(100L);
        assertThat(detail.title()).isEqualTo("Mat Biec");
        assertThat(sampleBook.getViewCount()).isEqualTo(11);
    }

    @Test
    @DisplayName("getById() - Không tìm thấy sách ném lỗi 404 NOT_FOUND")
    void testGetByIdNotFound() {
        when(bookRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> bookService.getById(999L, false))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.NOT_FOUND);
    }

    @Test
    @DisplayName("getById() - Public caller không xem được sách chưa công bố")
    void testGetByIdHidesUnpublishedBook() {
        sampleBook.setStatus("draft");
        when(bookRepository.findById(100L)).thenReturn(Optional.of(sampleBook));

        assertThatThrownBy(() -> bookService.getById(100L, false))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.NOT_FOUND);
        assertThat(sampleBook.getViewCount()).isEqualTo(10);
        verifyNoInteractions(bookCopyRepository);
    }

    @Test
    @DisplayName("create() - Validation: salePrice lớn hơn price ném lỗi 400 BAD_REQUEST")
    void testCreateSalePriceGreaterThanPrice() {
        BookDtos.BookRequest request = new BookDtos.BookRequest(
                "Sach Test", null, null, null, null, "Mo ta", "Ngan",
                new BigDecimal("100000"),
                new BigDecimal("150000"), // salePrice > price
                10, (short) 200, null, "Tieng Viet", "Bia mem", null, null,
                null, null, null, null, null, null, "published", null, null
        );

        assertThatThrownBy(() -> bookService.create(request))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.BAD_REQUEST)
                .hasMessageContaining("không được lớn hơn giá gốc");
    }

    @Test
    @DisplayName("create() - Validation: trùng ISBN ném lỗi 409 CONFLICT")
    void testCreateDuplicateIsbn() {
        BookDtos.BookRequest request = new BookDtos.BookRequest(
                "Sach Test", null, null, "978-123456", null, "Mo ta", "Ngan",
                new BigDecimal("100000"), null, 10, (short) 200, null,
                "Tieng Viet", "Bia mem", null, null,
                null, null, null, null, null, null, "published", null, null
        );

        when(bookRepository.existsByIsbn("978-123456")).thenReturn(true);

        assertThatThrownBy(() -> bookService.create(request))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.CONFLICT)
                .hasMessageContaining("ISBN đã tồn tại");
    }

    @Test
    @DisplayName("create() - Tạo sách thành công với slug tự sinh và discount tính tự động")
    void testCreateSuccess() {
        BookDtos.BookRequest request = new BookDtos.BookRequest(
                "Đắc Nhân Tâm", null, "Bí quyết thành công", null, null, "Mô tả chi tiết", "Mô tả ngắn",
                new BigDecimal("100000"),
                new BigDecimal("80000"),
                20, (short) 320, null, "Tiếng Việt", "Bìa mềm", null, null,
                1L, "cover.jpg", List.of("img1.jpg"), true, false, true, "published",
                Set.of(1L), Set.of(1L)
        );

        when(publisherRepository.findById(1L)).thenReturn(Optional.of(samplePublisher));
        when(authorRepository.findAllById(any())).thenReturn(List.of(sampleAuthor));
        when(categoryRepository.findAllById(any())).thenReturn(List.of(sampleCategory));
        when(bookRepository.existsBySlugIgnoreCase(anyString())).thenReturn(false);

        when(bookRepository.save(any(Book.class))).thenAnswer(invocation -> {
            Book saved = invocation.getArgument(0);
            saved.setId(200L);
            return saved;
        });

        BookDtos.BookDetailResponse response = bookService.create(request);

        assertThat(response).isNotNull();
        assertThat(response.id()).isEqualTo(200L);
        assertThat(response.slug()).isEqualTo("dac-nhan-tam");
        assertThat(response.discountPercent()).isEqualTo((short) 20);
        assertThat(response.publisher().id()).isEqualTo(1L);
    }

    @Test
    @DisplayName("delete() - Xóa sách thành công")
    void testDeleteSuccess() {
        when(bookRepository.findById(100L)).thenReturn(Optional.of(sampleBook));
        doNothing().when(bookRepository).delete(sampleBook);

        bookService.delete(100L);

        verify(bookRepository, times(1)).delete(sampleBook);
    }
}
