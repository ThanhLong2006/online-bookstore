package com.example.app.author.controller;

import com.example.app.author.dto.AuthorDtos;
import com.example.app.author.service.AuthorService;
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
class AuthorControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AuthorService authorService;

    @Test
    @DisplayName("GET /api/authors - Public API truy cập thành công")
    void testPublicGetAuthors() throws Exception {
        when(authorService.list(any(), any(), any(), anyBoolean())).thenReturn(new PageImpl<>(List.of()));

        mockMvc.perform(get("/api/authors"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("POST /api/authors - USER không có quyền tạo tác giả trả về 403 Forbidden")
    void testCreateAuthorUserForbidden() throws Exception {
        AuthorDtos.AuthorRequest req = new AuthorDtos.AuthorRequest(
                "Tác giả test", null, null, null, null, null, null, null, true
        );

        mockMvc.perform(post("/api/authors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin@test.com", roles = "ADMIN")
    @DisplayName("POST /api/authors - ADMIN tạo tác giả thành công trả về 201 Created")
    void testCreateAuthorAdminSuccess() throws Exception {
        AuthorDtos.AuthorRequest req = new AuthorDtos.AuthorRequest(
                "Tác giả test", null, null, null, null, null, null, null, true
        );

        AuthorDtos.AuthorResponse res = new AuthorDtos.AuthorResponse(
                1L, "Tác giả test", "tac-gia-test", null, null, null, null, null, null, true, Instant.now(), Instant.now()
        );

        when(authorService.create(any())).thenReturn(res);

        mockMvc.perform(post("/api/authors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1L))
                .andExpect(jsonPath("$.fullName").value("Tác giả test"));
    }
}
