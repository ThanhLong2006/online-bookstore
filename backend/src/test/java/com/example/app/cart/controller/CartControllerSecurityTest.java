package com.example.app.cart.controller;

import com.example.app.cart.dto.CartDtos;
import com.example.app.cart.service.CartService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class CartControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private CartService cartService;

    @Test
    @DisplayName("GET /api/cart - Guest có thể xem giỏ hàng mà không cần token")
    void testGuestGetCart() throws Exception {
        CartDtos.CartResponse res = new CartDtos.CartResponse(List.of(), 0, BigDecimal.ZERO);
        when(cartService.getCart(any(), eq("guest-session-123"))).thenReturn(res);

        mockMvc.perform(get("/api/cart")
                        .header("X-Session-Id", "guest-session-123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(0));
    }

    @Test
    @DisplayName("POST /api/cart/items - Guest có thể thêm sản phẩm vào giỏ hàng")
    void testGuestAddToCart() throws Exception {
        CartDtos.AddToCartRequest req = new CartDtos.AddToCartRequest(100L, 2, "guest-session-123");
        CartDtos.CartResponse res = new CartDtos.CartResponse(List.of(), 2, new BigDecimal("100000"));
        when(cartService.addItem(any(), any())).thenReturn(res);

        mockMvc.perform(post("/api/cart/items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(2));
    }

    @Test
    @DisplayName("POST /api/cart/merge - Chưa đăng nhập không thể merge cart (401)")
    void testMergeCartUnauthenticated() throws Exception {
        CartDtos.MergeCartRequest req = new CartDtos.MergeCartRequest("guest-session-123");

        mockMvc.perform(post("/api/cart/merge")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("POST /api/cart/merge - Đã đăng nhập thực hiện merge cart thành công (200 OK)")
    void testMergeCartAuthenticated() throws Exception {
        CartDtos.MergeCartRequest req = new CartDtos.MergeCartRequest("guest-session-123");
        CartDtos.CartResponse res = new CartDtos.CartResponse(List.of(), 5, new BigDecimal("250000"));
        when(cartService.mergeCart(eq("user@test.com"), eq("guest-session-123"))).thenReturn(res);

        mockMvc.perform(post("/api/cart/merge")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(5));
    }
}
