package com.example.app.cart.service;

import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.cart.dto.CartDtos;
import com.example.app.cart.entity.CartItem;
import com.example.app.cart.repository.CartItemRepository;
import com.example.app.common.exception.AppException;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private CartItemRepository cartItemRepository;

    @Mock
    private BookRepository bookRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private CartService cartService;

    private User sampleUser;
    private Book sampleBook;
    private CartItem sampleCartItem;

    @BeforeEach
    void setUp() {
        sampleUser = User.builder().id(1L).email("user@test.com").fullName("Nguyen Van A").build();
        sampleBook = Book.builder()
                .id(100L)
                .title("Dế Mèn Phiêu Lưu Ký")
                .slug("de-men-phieu-luu-ky")
                .price(new BigDecimal("50000"))
                .salePrice(new BigDecimal("40000"))
                .discountPercent((short) 20)
                .stock(10)
                .status("published")
                .build();

        sampleCartItem = CartItem.builder()
                .id(1L)
                .user(sampleUser)
                .book(sampleBook)
                .quantity(2)
                .build();
    }

    @Test
    @DisplayName("getCart() - Tính đúng tổng số lượng và tổng tiền giỏ hàng")
    void testGetCartTotals() {
        when(userRepository.findByEmailIgnoreCase("user@test.com")).thenReturn(Optional.of(sampleUser));
        when(cartItemRepository.findByUserIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(sampleCartItem));

        CartDtos.CartResponse cart = cartService.getCart("user@test.com", null);

        assertThat(cart.items()).hasSize(1);
        assertThat(cart.totalItems()).isEqualTo(2);
        assertThat(cart.totalPrice()).isEqualByComparingTo("80000"); // 40000 * 2
    }

    @Test
    @DisplayName("addItem() - Thêm vào giỏ thành công cho Guest")
    void testAddItemGuest() {
        when(bookRepository.findById(100L)).thenReturn(Optional.of(sampleBook));
        when(cartItemRepository.findBySessionIdAndBookId("guest-123", 100L)).thenReturn(Optional.empty());
        when(cartItemRepository.save(any(CartItem.class))).thenAnswer(inv -> inv.getArgument(0));
        when(cartItemRepository.findBySessionIdOrderByCreatedAtDesc("guest-123"))
                .thenReturn(List.of(CartItem.builder().id(1L).sessionId("guest-123").book(sampleBook).quantity(3).build()));

        CartDtos.AddToCartRequest req = new CartDtos.AddToCartRequest(100L, 3, "guest-123");
        CartDtos.CartResponse cart = cartService.addItem(null, req);

        assertThat(cart.totalItems()).isEqualTo(3);
        assertThat(cart.totalPrice()).isEqualByComparingTo("120000");
    }

    @Test
    @DisplayName("addItem() - Số lượng vượt quá tồn kho ném lỗi 400 Bad Request")
    void testAddItemExceedStock() {
        when(bookRepository.findById(100L)).thenReturn(Optional.of(sampleBook));

        CartDtos.AddToCartRequest req = new CartDtos.AddToCartRequest(100L, 15, "guest-123"); // stock is 10

        assertThatThrownBy(() -> cartService.addItem(null, req))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.BAD_REQUEST)
                .hasMessageContaining("vượt quá tồn kho");
    }

    @Test
    @DisplayName("updateItem() - Cập nhật số lượng sản phẩm trong giỏ")
    void testUpdateItemQuantity() {
        when(userRepository.findByEmailIgnoreCase("user@test.com")).thenReturn(Optional.of(sampleUser));
        when(cartItemRepository.findByIdAndUserId(1L, 1L)).thenReturn(Optional.of(sampleCartItem));
        when(cartItemRepository.findByUserIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(sampleCartItem));

        CartDtos.UpdateCartItemRequest req = new CartDtos.UpdateCartItemRequest(5, null);
        CartDtos.CartResponse res = cartService.updateItem("user@test.com", 1L, req);

        assertThat(sampleCartItem.getQuantity()).isEqualTo(5);
        assertThat(res.totalItems()).isEqualTo(5);
        assertThat(res.totalPrice()).isEqualByComparingTo("200000"); // 40000 * 5
    }

    @Test
    @DisplayName("mergeCart() - Gộp giỏ hàng từ Guest sang User khi đăng nhập")
    void testMergeCart() {
        when(userRepository.findByEmailIgnoreCase("user@test.com")).thenReturn(Optional.of(sampleUser));

        CartItem guestItem = CartItem.builder()
                .id(2L)
                .sessionId("guest-123")
                .book(sampleBook)
                .quantity(3)
                .build();

        when(cartItemRepository.findBySessionIdOrderByCreatedAtDesc("guest-123")).thenReturn(List.of(guestItem));
        when(cartItemRepository.findByUserIdAndBookId(1L, 100L)).thenReturn(Optional.of(sampleCartItem)); // user already has 2
        when(cartItemRepository.findByUserIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(sampleCartItem));

        CartDtos.CartResponse merged = cartService.mergeCart("user@test.com", "guest-123");

        assertThat(sampleCartItem.getQuantity()).isEqualTo(5); // 2 + 3 = 5
        verify(cartItemRepository).delete(guestItem);
    }
}
