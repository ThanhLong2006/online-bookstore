package com.example.app.cart.service;

import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.cart.dto.CartDtos;
import com.example.app.cart.entity.CartItem;
import com.example.app.cart.repository.CartItemRepository;
import com.example.app.common.exception.AppException;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CartService {
    private final CartItemRepository cartItemRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public CartDtos.CartResponse getCart(String email, String sessionId) {
        List<CartItem> items = getCartItems(email, sessionId);
        return buildCartResponse(items);
    }

    @Transactional
    public CartDtos.CartResponse addItem(String email, CartDtos.AddToCartRequest req) {
        Book book = bookRepository.findById(req.bookId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sách với id: " + req.bookId()));

        if (!"published".equalsIgnoreCase(book.getStatus())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Sách hiện không thể đặt mua");
        }

        if (book.getStock() == null || book.getStock() <= 0) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Sách đã hết hàng");
        }

        User user = email != null ? getUser(email) : null;
        String sessionId = (user == null) ? resolveSessionId(req.sessionId()) : null;

        Optional<CartItem> existingOpt = user != null
                ? cartItemRepository.findByUserIdAndBookId(user.getId(), book.getId())
                : cartItemRepository.findBySessionIdAndBookId(sessionId, book.getId());

        if (existingOpt.isPresent()) {
            CartItem existing = existingOpt.get();
            int newQuantity = existing.getQuantity() + req.quantity();
            if (newQuantity > book.getStock()) {
                throw new AppException(HttpStatus.BAD_REQUEST,
                        "Số lượng yêu cầu vượt quá tồn kho (Còn lại: " + book.getStock() + ", trong giỏ: " + existing.getQuantity() + ")");
            }
            existing.setQuantity(newQuantity);
            cartItemRepository.save(existing);
        } else {
            if (req.quantity() > book.getStock()) {
                throw new AppException(HttpStatus.BAD_REQUEST,
                        "Số lượng yêu cầu vượt quá tồn kho (Còn lại: " + book.getStock() + ")");
            }
            CartItem item = CartItem.builder()
                    .user(user)
                    .sessionId(sessionId)
                    .book(book)
                    .quantity(req.quantity())
                    .build();
            cartItemRepository.save(item);
        }

        return getCart(email, sessionId);
    }

    @Transactional
    public CartDtos.CartResponse updateItem(String email, Long itemId, CartDtos.UpdateCartItemRequest req) {
        User user = email != null ? getUser(email) : null;
        String sessionId = (user == null) ? req.sessionId() : null;

        CartItem item = user != null
                ? cartItemRepository.findByIdAndUserId(itemId, user.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm trong giỏ hàng"))
                : cartItemRepository.findByIdAndSessionId(itemId, sessionId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm trong giỏ hàng"));

        Book book = item.getBook();
        if (req.quantity() > book.getStock()) {
            throw new AppException(HttpStatus.BAD_REQUEST,
                    "Số lượng yêu cầu vượt quá tồn kho (Còn lại: " + book.getStock() + ")");
        }

        item.setQuantity(req.quantity());
        cartItemRepository.save(item);

        return getCart(email, sessionId);
    }

    @Transactional
    public CartDtos.CartResponse removeItem(String email, Long itemId, String sessionId) {
        User user = email != null ? getUser(email) : null;

        CartItem item = user != null
                ? cartItemRepository.findByIdAndUserId(itemId, user.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm trong giỏ hàng"))
                : cartItemRepository.findByIdAndSessionId(itemId, sessionId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm trong giỏ hàng"));

        cartItemRepository.delete(item);
        return getCart(email, sessionId);
    }

    @Transactional
    public void clearCart(String email, String sessionId) {
        if (email != null) {
            User user = getUser(email);
            cartItemRepository.deleteByUserId(user.getId());
        } else if (sessionId != null && !sessionId.isBlank()) {
            cartItemRepository.deleteBySessionId(sessionId.trim());
        }
    }

    @Transactional
    public CartDtos.CartResponse mergeCart(String email, String guestSessionId) {
        if (email == null || guestSessionId == null || guestSessionId.isBlank()) {
            return getCart(email, null);
        }

        User user = getUser(email);
        List<CartItem> guestItems = cartItemRepository.findBySessionIdOrderByCreatedAtDesc(guestSessionId.trim());

        for (CartItem guestItem : guestItems) {
            Book book = guestItem.getBook();
            Optional<CartItem> userItemOpt = cartItemRepository.findByUserIdAndBookId(user.getId(), book.getId());

            if (userItemOpt.isPresent()) {
                CartItem userItem = userItemOpt.get();
                int mergedQty = Math.min(userItem.getQuantity() + guestItem.getQuantity(), book.getStock());
                userItem.setQuantity(mergedQty);
                cartItemRepository.save(userItem);
                cartItemRepository.delete(guestItem);
            } else {
                int validQty = Math.min(guestItem.getQuantity(), book.getStock());
                guestItem.setUser(user);
                guestItem.setSessionId(null);
                guestItem.setQuantity(validQty);
                cartItemRepository.save(guestItem);
            }
        }

        return getCart(email, null);
    }

    private List<CartItem> getCartItems(String email, String sessionId) {
        if (email != null) {
            User user = getUser(email);
            return cartItemRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        } else if (sessionId != null && !sessionId.isBlank()) {
            return cartItemRepository.findBySessionIdOrderByCreatedAtDesc(sessionId.trim());
        }
        return List.of();
    }

    private CartDtos.CartResponse buildCartResponse(List<CartItem> items) {
        List<CartDtos.CartItemResponse> itemResponses = items.stream().map(item -> {
            Book book = item.getBook();
            BigDecimal effectivePrice = book.getSalePrice() != null ? book.getSalePrice() : book.getPrice();
            BigDecimal subtotal = effectivePrice.multiply(BigDecimal.valueOf(item.getQuantity()));

            return new CartDtos.CartItemResponse(
                    item.getId(),
                    book.getId(),
                    book.getTitle(),
                    book.getSlug(),
                    book.getCoverImage(),
                    book.getPrice(),
                    effectivePrice,
                    book.getDiscountPercent(),
                    book.getStock(),
                    item.getQuantity(),
                    subtotal
            );
        }).toList();

        int totalItems = itemResponses.stream().mapToInt(CartDtos.CartItemResponse::quantity).sum();
        BigDecimal totalPrice = itemResponses.stream()
                .map(CartDtos.CartItemResponse::subtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new CartDtos.CartResponse(itemResponses, totalItems, totalPrice);
    }

    private String resolveSessionId(String sessionId) {
        if (sessionId == null || sessionId.isBlank()) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Session ID hoặc đăng nhập là bắt buộc để thao tác giỏ hàng");
        }
        return sessionId.trim();
    }

    private User getUser(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng"));
    }
}
