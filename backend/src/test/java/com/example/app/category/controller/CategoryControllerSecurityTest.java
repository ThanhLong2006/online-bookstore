package com.example.app.category.controller;

import com.example.app.category.dto.CategoryDtos;
import com.example.app.category.service.CategoryService;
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
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class CategoryControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private CategoryService categoryService;

    @Test
    @DisplayName("GET /api/categories - Public API truy cập thành công")
    void testPublicGetCategories() throws Exception {
        when(categoryService.getAllCategories(true, false)).thenReturn(List.of());

        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("POST /api/categories - USER không có quyền tạo danh mục trả về 403 Forbidden")
    void testCreateCategoryUserForbidden() throws Exception {
        CategoryDtos.CategoryRequest req = new CategoryDtos.CategoryRequest(
                "Danh mục mới", null, null, "Mô tả", null, 1, true
        );

        mockMvc.perform(post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin@test.com", roles = "ADMIN")
    @DisplayName("POST /api/categories - ADMIN tạo danh mục thành công trả về 201 Created")
    void testCreateCategoryAdminSuccess() throws Exception {
        CategoryDtos.CategoryRequest req = new CategoryDtos.CategoryRequest(
                "Danh mục mới", null, null, "Mô tả", null, 1, true
        );

        CategoryDtos.CategoryResponse res = new CategoryDtos.CategoryResponse(
                10L, "Danh mục mới", "danh-muc-moi", null, null, "Mô tả", null, 1, true, Instant.now(), Instant.now()
        );

        when(categoryService.create(any())).thenReturn(res);

        mockMvc.perform(post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(10L))
                .andExpect(jsonPath("$.name").value("Danh mục mới"));
    }
}
