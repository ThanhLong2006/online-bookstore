package com.example.app.user.controller;

import com.example.app.auth.dto.AuthDtos;
import com.example.app.user.dto.UserProfileDtos;
import com.example.app.user.service.UserService;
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

import java.time.LocalDate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class UserControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private UserService userService;

    @Test
    @DisplayName("PUT /api/users/profile - Chưa đăng nhập trả về 401 Unauthorized")
    void testUpdateProfileUnauthenticated() throws Exception {
        UserProfileDtos.UpdateProfileRequest req = new UserProfileDtos.UpdateProfileRequest(
                "Nguyen Van A", "0901234567", "Nam", LocalDate.of(1990, 1, 1), null
        );

        mockMvc.perform(put("/api/users/profile")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("PUT /api/users/profile - Đã đăng nhập cập nhật hồ sơ thành công 200 OK")
    void testUpdateProfileAuthenticated() throws Exception {
        UserProfileDtos.UpdateProfileRequest req = new UserProfileDtos.UpdateProfileRequest(
                "Nguyen Van A", "0901234567", "Nam", LocalDate.of(1990, 1, 1), null
        );

        AuthDtos.ProfileResponse res = new AuthDtos.ProfileResponse(
                1L, "user@test.com", "Nguyen Van A", "USER", true,
                "0901234567", null, "Nam", LocalDate.of(1990, 1, 1)
        );

        when(userService.updateProfile(eq("user@test.com"), any())).thenReturn(res);

        mockMvc.perform(put("/api/users/profile")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Nguyen Van A"));
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("PUT /api/users/change-password - Đổi mật khẩu thành công 204 No Content")
    void testChangePasswordSuccess() throws Exception {
        UserProfileDtos.ChangePasswordRequest req = new UserProfileDtos.ChangePasswordRequest(
                "old_password", "new_password_123"
        );

        doNothing().when(userService).changePassword(eq("user@test.com"), any());

        mockMvc.perform(put("/api/users/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isNoContent());
    }
}
