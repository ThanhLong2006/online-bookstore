package com.example.app.cart.controller;

import com.example.app.cart.dto.CartDtos;
import com.example.app.cart.service.CartService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {
    private final CartService cartService;

    @GetMapping
    public ResponseEntity<CartDtos.CartResponse> getCart(
            Authentication auth,
            @RequestHeader(value = "X-Session-Id", required = false) String headerSessionId,
            @RequestParam(required = false) String sessionId
    ) {
        String email = auth != null ? auth.getName() : null;
        String sid = headerSessionId != null ? headerSessionId : sessionId;
        return ResponseEntity.ok(cartService.getCart(email, sid));
    }

    @PostMapping("/items")
    public ResponseEntity<CartDtos.CartResponse> addItem(
            Authentication auth,
            @RequestHeader(value = "X-Session-Id", required = false) String headerSessionId,
            @Valid @RequestBody CartDtos.AddToCartRequest req
    ) {
        String email = auth != null ? auth.getName() : null;
        String sid = req.sessionId() != null ? req.sessionId() : headerSessionId;
        CartDtos.AddToCartRequest finalReq = new CartDtos.AddToCartRequest(req.bookId(), req.quantity(), sid);
        return ResponseEntity.ok(cartService.addItem(email, finalReq));
    }

    @PutMapping("/items/{id}")
    public ResponseEntity<CartDtos.CartResponse> updateItem(
            Authentication auth,
            @PathVariable Long id,
            @RequestHeader(value = "X-Session-Id", required = false) String headerSessionId,
            @Valid @RequestBody CartDtos.UpdateCartItemRequest req
    ) {
        String email = auth != null ? auth.getName() : null;
        String sid = req.sessionId() != null ? req.sessionId() : headerSessionId;
        CartDtos.UpdateCartItemRequest finalReq = new CartDtos.UpdateCartItemRequest(req.quantity(), sid);
        return ResponseEntity.ok(cartService.updateItem(email, id, finalReq));
    }

    @DeleteMapping("/items/{id}")
    public ResponseEntity<CartDtos.CartResponse> removeItem(
            Authentication auth,
            @PathVariable Long id,
            @RequestHeader(value = "X-Session-Id", required = false) String headerSessionId,
            @RequestParam(required = false) String sessionId
    ) {
        String email = auth != null ? auth.getName() : null;
        String sid = headerSessionId != null ? headerSessionId : sessionId;
        return ResponseEntity.ok(cartService.removeItem(email, id, sid));
    }

    @DeleteMapping
    public ResponseEntity<Void> clearCart(
            Authentication auth,
            @RequestHeader(value = "X-Session-Id", required = false) String headerSessionId,
            @RequestParam(required = false) String sessionId
    ) {
        String email = auth != null ? auth.getName() : null;
        String sid = headerSessionId != null ? headerSessionId : sessionId;
        cartService.clearCart(email, sid);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/merge")
    public ResponseEntity<CartDtos.CartResponse> mergeCart(
            Authentication auth,
            @Valid @RequestBody CartDtos.MergeCartRequest req
    ) {
        return ResponseEntity.ok(cartService.mergeCart(auth.getName(), req.sessionId()));
    }
}
