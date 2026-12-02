package com.example.app.copy.service;

import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.common.exception.AppException;
import com.example.app.copy.dto.BookCopyDtos;
import com.example.app.copy.entity.BookCopy;
import com.example.app.copy.repository.BookCopyRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookCopyServiceTest {

    @Mock
    private BookCopyRepository bookCopyRepository;

    @Mock
    private BookRepository bookRepository;

    @InjectMocks
    private BookCopyService bookCopyService;

    @Test
    @DisplayName("create() - Tạo bản sao thành công và đồng bộ số lượng lên Book")
    void testCreateSuccess() {
        Book book = Book.builder().id(1L).title("Dế Mèn Phiêu Lưu Ký").slug("de-men").build();
        BookCopyDtos.CreateBookCopyRequest req = new BookCopyDtos.CreateBookCopyRequest(
                1L, "BC-0001", "new", "A1-01", LocalDate.now(), "Nhập kho mới"
        );

        when(bookCopyRepository.existsByBarcode("BC-0001")).thenReturn(false);
        when(bookRepository.findById(1L)).thenReturn(Optional.of(book));
        when(bookCopyRepository.save(any(BookCopy.class))).thenAnswer(inv -> {
            BookCopy c = inv.getArgument(0);
            c.setId(10L);
            return c;
        });
        when(bookCopyRepository.countByBookId(1L)).thenReturn(1);
        when(bookCopyRepository.countByBookIdAndIsAvailableTrue(1L)).thenReturn(1);

        BookCopyDtos.BookCopyResponse res = bookCopyService.create(req);

        assertThat(res.id()).isEqualTo(10L);
        assertThat(res.barcode()).isEqualTo("BC-0001");
        assertThat(res.isAvailable()).isTrue();
        assertThat(book.getTotalCopies()).isEqualTo(1);
        assertThat(book.getAvailableCopies()).isEqualTo(1);
        verify(bookRepository).save(book);
    }

    @Test
    @DisplayName("create() - Trùng mã vạch ném 409 CONFLICT")
    void testCreateDuplicateBarcode() {
        BookCopyDtos.CreateBookCopyRequest req = new BookCopyDtos.CreateBookCopyRequest(
                1L, "BC-0001", "good", "A1-01", LocalDate.now(), null
        );
        when(bookCopyRepository.existsByBarcode("BC-0001")).thenReturn(true);

        assertThatThrownBy(() -> bookCopyService.create(req))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.CONFLICT);
    }

    @Test
    @DisplayName("getByBarcode() - Không tìm thấy ném 404 NOT_FOUND")
    void testGetByBarcodeNotFound() {
        when(bookCopyRepository.findByBarcode("INVALID")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> bookCopyService.getByBarcode("INVALID"))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.NOT_FOUND);
    }

    @Test
    @DisplayName("update() - Bản sao hư hỏng không thể còn khả dụng")
    void testUpdateDamagedCopyCannotRemainAvailable() {
        Book book = Book.builder().id(1L).title("Dế Mèn Phiêu Lưu Ký").build();
        BookCopy copy = BookCopy.builder()
                .id(10L).book(book).barcode("BC-001")
                .condition("good").status("AVAILABLE").isAvailable(true)
                .build();
        when(bookCopyRepository.findById(10L)).thenReturn(Optional.of(copy));
        when(bookCopyRepository.save(any(BookCopy.class))).thenAnswer(inv -> inv.getArgument(0));
        when(bookCopyRepository.countByBookId(1L)).thenReturn(1);
        when(bookCopyRepository.countByBookIdAndIsAvailableTrue(1L)).thenReturn(0);

        BookCopyDtos.BookCopyResponse response = bookCopyService.update(
                10L, new BookCopyDtos.UpdateBookCopyRequest("damaged", null, null, null, null));

        assertThat(response.status()).isEqualTo("DAMAGED");
        assertThat(response.isAvailable()).isFalse();
        assertThat(book.getAvailableCopies()).isZero();
    }

    @Test
    @DisplayName("update() - Bản sao bị mất không thể còn khả dụng")
    void testUpdateLostCopyCannotRemainAvailable() {
        Book book = Book.builder().id(1L).title("Dế Mèn Phiêu Lưu Ký").build();
        BookCopy copy = BookCopy.builder()
                .id(10L).book(book).barcode("BC-001")
                .condition("good").status("AVAILABLE").isAvailable(true)
                .build();
        when(bookCopyRepository.findById(10L)).thenReturn(Optional.of(copy));
        when(bookCopyRepository.save(any(BookCopy.class))).thenAnswer(inv -> inv.getArgument(0));
        when(bookCopyRepository.countByBookId(1L)).thenReturn(1);
        when(bookCopyRepository.countByBookIdAndIsAvailableTrue(1L)).thenReturn(0);

        BookCopyDtos.BookCopyResponse response = bookCopyService.update(
                10L, new BookCopyDtos.UpdateBookCopyRequest("lost", null, null, null, null));

        assertThat(response.status()).isEqualTo("LOST");
        assertThat(response.isAvailable()).isFalse();
        assertThat(book.getAvailableCopies()).isZero();
    }
}
