package com.example.app.publisher.controller;

import com.example.app.publisher.dto.PublisherDtos;
import com.example.app.publisher.service.PublisherService;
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
class PublisherControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private PublisherService publisherService;

    @Test
    @DisplayName("GET /api/publishers - Public API truy cập thành công")
    void testPublicGetPublishers() throws Exception {
        when(publisherService.list(any(), any(), any(), anyBoolean())).thenReturn(new PageImpl<>(List.of()));

        mockMvc.perform(get("/api/publishers"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("POST /api/publishers - USER không có quyền tạo NXB trả về 403 Forbidden")
    void testCreatePublisherUserForbidden() throws Exception {
        PublisherDtos.PublisherRequest req = new PublisherDtos.PublisherRequest(
                "NXB Test", null, null, null, null, null, null, true
        );

        mockMvc.perform(post("/api/publishers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin@test.com", roles = "ADMIN")
    @DisplayName("POST /api/publishers - ADMIN tạo NXB thành công trả về 201 Created")
    void testCreatePublisherAdminSuccess() throws Exception {
        PublisherDtos.PublisherRequest req = new PublisherDtos.PublisherRequest(
                "NXB Test", null, null, null, null, null, null, true
        );

        PublisherDtos.PublisherResponse res = new PublisherDtos.PublisherResponse(
                1L, "NXB Test", "nxb-test", null, null, null, null, null, true, Instant.now(), Instant.now()
        );

        when(publisherService.create(any())).thenReturn(res);

        mockMvc.perform(post("/api/publishers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1L))
                .andExpect(jsonPath("$.name").value("NXB Test"));
    }
}
