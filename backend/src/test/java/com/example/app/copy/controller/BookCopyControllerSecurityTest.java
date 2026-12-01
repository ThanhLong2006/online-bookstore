package com.example.app.copy.controller;

import com.example.app.copy.dto.BookCopyDtos;
import com.example.app.copy.service.BookCopyService;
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

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class BookCopyControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private BookCopyService bookCopyService;

    @Test
    @DisplayName("GET /api/book-copies/book/1/available - Public API truy cập thành công")
    void testPublicGetAvailableCopies() throws Exception {
        when(bookCopyService.getAvailableCopies(1L)).thenReturn(List.of());

        mockMvc.perform(get("/api/book-copies/book/1/available"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("POST /api/book-copies - Role USER bị từ chối 403 Forbidden")
    void testCreateForbiddenForUser() throws Exception {
        BookCopyDtos.CreateBookCopyRequest req = new BookCopyDtos.CreateBookCopyRequest(
                1L, "BC-0001", "good", "A1-01", LocalDate.now(), null
        );

        mockMvc.perform(post("/api/book-copies")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "librarian@test.com", roles = "LIBRARIAN")
    @DisplayName("POST /api/book-copies - Role LIBRARIAN tạo thành công 201 Created")
    void testCreateSuccessForLibrarian() throws Exception {
        BookCopyDtos.CreateBookCopyRequest req = new BookCopyDtos.CreateBookCopyRequest(
                1L, "BC-0001", "good", "A1-01", LocalDate.now(), null
        );
        BookCopyDtos.BookCopyResponse res = new BookCopyDtos.BookCopyResponse(
                1L, 1L, "Sách Test", "BC-0001", "good", "AVAILABLE", "A1-01", true, LocalDate.now(), null, Instant.now(), Instant.now()
        );
        when(bookCopyService.create(any())).thenReturn(res);

        mockMvc.perform(post("/api/book-copies")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.barcode").value("BC-0001"));
    }

    @Test
    @WithMockUser(username = "librarian@test.com", roles = "LIBRARIAN")
    @DisplayName("DELETE /api/book-copies/1 - Role LIBRARIAN bị từ chối 403 (chỉ ADMIN)")
    void testDeleteForbiddenForLibrarian() throws Exception {
        mockMvc.perform(delete("/api/book-copies/1"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "staff@test.com", roles = "STAFF")
    @DisplayName("GET /api/book-copies - Role STAFF truy cập thành công")
    void testGetAllSuccessForStaff() throws Exception {
        when(bookCopyService.getAll(any(), any(), any(), any())).thenReturn(org.springframework.data.domain.Page.empty());

        mockMvc.perform(get("/api/book-copies"))
                .andExpect(status().isOk());
    }
}
