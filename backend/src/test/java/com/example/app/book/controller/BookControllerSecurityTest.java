package com.example.app.book.controller;

import com.example.app.book.dto.BookDtos;
import com.example.app.book.service.BookService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.domain.PageImpl;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class BookControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private BookService bookService;

    @Test
    @DisplayName("GET /api/books - Public API truy cập thành công không cần token")
    void testPublicGetBooks() throws Exception {
        when(bookService.list(any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), anyBoolean()))
                .thenReturn(new PageImpl<>(List.of()));

        mockMvc.perform(get("/api/books"))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("GET /api/books/{id} - Public API xem chi tiết sách thành công")
    void testPublicGetBookById() throws Exception {
        BookDtos.BookDetailResponse detail = new BookDtos.BookDetailResponse(
                1L, "978123456", null, "Sách Hay", "sach-hay", null, "Mô tả", "Ngắn",
                new BigDecimal("100000"), null, (short) 0, 10, 0, 0, (short) 100, null,
                "Tiếng Việt", "Bìa mềm", null, null, null, null, List.of(),
                BigDecimal.ZERO, 0, 0, 0, false, false, false, "published",
                List.of(), List.of(), Instant.now(), Instant.now()
        );

        when(bookService.getById(1L, false)).thenReturn(detail);

        mockMvc.perform(get("/api/books/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Sách Hay"));
    }

    @Test
    @DisplayName("POST /api/books - Chưa đăng nhập trả về 401 Unauthorized")
    void testCreateBookUnauthenticated() throws Exception {
        BookDtos.BookRequest req = new BookDtos.BookRequest(
                "Sách Mới", null, null, null, null, "Mô tả", null,
                new BigDecimal("100000"), null, 10, null, null, null, null, null, null,
                null, null, null, null, null, null, "published", null, null
        );

        mockMvc.perform(post("/api/books")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("POST /api/books - Đăng nhập với quyền USER (không phải ADMIN) bị từ chối 403 Forbidden")
    void testCreateBookUnauthorizedUserRole() throws Exception {
        BookDtos.BookRequest req = new BookDtos.BookRequest(
                "Sách Mới", null, null, null, null, "Mô tả", null,
                new BigDecimal("100000"), null, 10, null, null, null, null, null, null,
                null, null, null, null, null, null, "published", null, null
        );

        mockMvc.perform(post("/api/books")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin@test.com", roles = "ADMIN")
    @DisplayName("POST /api/books - Đăng nhập với quyền ADMIN được phép tạo sách 201 Created")
    void testCreateBookAuthorizedAdminRole() throws Exception {
        BookDtos.BookRequest req = new BookDtos.BookRequest(
                "Sách Mới", null, null, null, null, "Mô tả", null,
                new BigDecimal("100000"), null, 10, null, null, null, null, null, null,
                null, null, null, null, null, null, "published", null, null
        );

        BookDtos.BookDetailResponse created = new BookDtos.BookDetailResponse(
                50L, null, null, "Sách Mới", "sach-moi", null, "Mô tả", null,
                new BigDecimal("100000"), null, (short) 0, 10, 0, 0, null, null,
                "Tiếng Việt", "Bìa mềm", null, null, null, null, List.of(),
                BigDecimal.ZERO, 0, 0, 0, false, false, false, "published",
                List.of(), List.of(), Instant.now(), Instant.now()
        );

        when(bookService.create(any())).thenReturn(created);

        mockMvc.perform(post("/api/books")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(50L))
                .andExpect(jsonPath("$.title").value("Sách Mới"));
    }

    @Test
    @WithMockUser(username = "admin@test.com", roles = "ADMIN")
    @DisplayName("POST /api/books - Validate lỗi dữ liệu (tên rỗng, giá âm) trả về 400 Bad Request")
    void testCreateBookValidationError() throws Exception {
        BookDtos.BookRequest invalidReq = new BookDtos.BookRequest(
                "", // title blank
                null, null, null, null, null, null,
                new BigDecimal("-50000"), // price negative
                null, -5, null, null, null, null, null, null,
                null, null, null, null, null, null, "published", null, null
        );

        mockMvc.perform(post("/api/books")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidReq)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));
    }
}
