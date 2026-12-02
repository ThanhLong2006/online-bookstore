package com.example.app.member.controller;

import com.example.app.member.service.LibraryMemberService;
import com.example.app.user.entity.Role;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.domain.Page;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.http.MediaType;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class LibraryMemberControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private LibraryMemberService memberService;

    @MockBean
    private UserRepository userRepository;

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("GET /api/readers - Role USER bị từ chối 403 Forbidden")
    void testGetAllReadersForbiddenForUser() throws Exception {
        mockMvc.perform(get("/api/readers"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "staff@test.com", roles = "STAFF")
    @DisplayName("GET /api/readers - Role STAFF truy cập thành công")
    void testGetAllReadersSuccessForStaff() throws Exception {
        when(memberService.getAll(any(), any())).thenReturn(Page.empty());

        mockMvc.perform(get("/api/readers"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("GET /api/readers/me - Độc giả xem thông tin thẻ của chính mình thành công")
    void testGetMyCardSuccessForUser() throws Exception {
        User u = User.builder().id(5L).email("user@test.com").fullName("Độc giả").role(Role.USER).build();
        when(userRepository.findByEmailIgnoreCase("user@test.com")).thenReturn(Optional.of(u));
        when(memberService.getByUserId(5L)).thenReturn(new com.example.app.member.dto.LibraryMemberDtos.MemberResponse(
                1L, 5L, "user@test.com", "Độc giả", null, "TV-001",
                LocalDate.now().plusYears(1), (short) 5, 0, true, null, Instant.now(), Instant.now()
        ));

        mockMvc.perform(get("/api/readers/me"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("DELETE /api/readers/1 - Role USER bị từ chối 403")
    void testDeleteReaderForbiddenForUser() throws Exception {
        mockMvc.perform(delete("/api/readers/1"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("GET /api/readers/1 - Role USER không được xem hồ sơ độc giả khác")
    void testGetReaderForbiddenForUser() throws Exception {
        mockMvc.perform(get("/api/readers/1"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("PUT /api/readers/1 - Role USER không được cập nhật thẻ")
    void testUpdateReaderForbiddenForUser() throws Exception {
        mockMvc.perform(put("/api/readers/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isActive\":false}"))
                .andExpect(status().isForbidden());
    }
}
