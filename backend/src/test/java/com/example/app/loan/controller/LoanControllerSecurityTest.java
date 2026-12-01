package com.example.app.loan.controller;

import com.example.app.loan.dto.LoanDtos;
import com.example.app.loan.service.LoanService;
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

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class LoanControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private LoanService loanService;

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("GET /api/loans/my - Độc giả xem lịch sử mượn của mình thành công")
    void testGetMyLoansSuccessForUser() throws Exception {
        when(loanService.getMyLoans(eq("user@test.com"), any())).thenReturn(new PageImpl<>(List.of()));

        mockMvc.perform(get("/api/loans/my"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("POST /api/loans - Role USER bị từ chối 403 Forbidden")
    void testCreateLoanForbiddenForUser() throws Exception {
        LoanDtos.CreateLoanRequest req = new LoanDtos.CreateLoanRequest(1L, List.of(10L), null, null);

        mockMvc.perform(post("/api/loans")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "lib@test.com", roles = "LIBRARIAN")
    @DisplayName("GET /api/loans - Role LIBRARIAN xem danh sách phiếu mượn thành công")
    void testGetAllLoansSuccessForLibrarian() throws Exception {
        when(loanService.getAll(any(), any(), any())).thenReturn(new PageImpl<>(List.of()));

        mockMvc.perform(get("/api/loans"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(username = "staff@test.com", roles = "STAFF")
    @DisplayName("GET /api/borrowings/overdue - Role STAFF xem danh sách quá hạn thành công")
    void testGetOverdueSuccessForStaff() throws Exception {
        when(loanService.getOverdueLoans(any())).thenReturn(new PageImpl<>(List.of()));

        mockMvc.perform(get("/api/borrowings/overdue"))
                .andExpect(status().isOk());
    }
}
