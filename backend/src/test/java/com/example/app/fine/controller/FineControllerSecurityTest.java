package com.example.app.fine.controller;

import com.example.app.fine.service.FineService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class FineControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private FineService fineService;

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("GET /api/fines/my/unpaid-total - Độc giả xem tổng tiền phạt của mình thành công")
    void testGetMyUnpaidTotal() throws Exception {
        when(fineService.getMyUnpaidTotal("user@test.com")).thenReturn(BigDecimal.valueOf(25000));

        mockMvc.perform(get("/api/fines/my/unpaid-total"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unpaidTotal").value(25000));
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("POST /api/fines/1/pay - Role USER không được phép xác nhận thu tiền phạt (403)")
    void testPayFineForbiddenForUser() throws Exception {
        mockMvc.perform(post("/api/fines/1/pay"))
                .andExpect(status().isForbidden());
    }
}
