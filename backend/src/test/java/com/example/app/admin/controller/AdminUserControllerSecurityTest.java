package com.example.app.admin.controller;

import com.example.app.admin.dto.AdminUserDtos;
import com.example.app.admin.service.AdminUserService;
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
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AdminUserControllerSecurityTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @MockBean private AdminUserService adminUserService;

    // ─── Helper: tạo UserResponse mẫu ───

    private AdminUserDtos.UserResponse sampleUser(Long id, String role) {
        return new AdminUserDtos.UserResponse(
                id, "staff" + id + "@lib.vn", "Nhân Viên " + id,
                role, true, true, null, null, null, null,
                null, Instant.now(), Instant.now()
        );
    }

    // ─────────────── 401: Chưa đăng nhập ───────────────

    @Test
    @DisplayName("GET /api/admin/users - Chưa đăng nhập trả về 401")
    void testListUsersUnauthenticated() throws Exception {
        mockMvc.perform(get("/api/admin/users"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    @DisplayName("POST /api/admin/users - Chưa đăng nhập trả về 401")
    void testCreateStaffUnauthenticated() throws Exception {
        AdminUserDtos.CreateStaffRequest req = new AdminUserDtos.CreateStaffRequest(
                "staff@lib.vn", "Nhân Viên", "password123", "STAFF", null, null, null
        );
        mockMvc.perform(post("/api/admin/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized());
    }

    // ─────────────── 403: Không phải ADMIN ───────────────

    @Test
    @WithMockUser(username = "staff@lib.vn", roles = "STAFF")
    @DisplayName("GET /api/admin/users - STAFF bị từ chối 403")
    void testListUsersForbiddenForStaff() throws Exception {
        mockMvc.perform(get("/api/admin/users"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @WithMockUser(username = "librarian@lib.vn", roles = "LIBRARIAN")
    @DisplayName("POST /api/admin/users - LIBRARIAN bị từ chối 403")
    void testCreateStaffForbiddenForLibrarian() throws Exception {
        AdminUserDtos.CreateStaffRequest req = new AdminUserDtos.CreateStaffRequest(
                "staff@lib.vn", "Nhân Viên", "password123", "STAFF", null, null, null
        );
        mockMvc.perform(post("/api/admin/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "user@lib.vn", roles = "USER")
    @DisplayName("PATCH /api/admin/users/{id}/role - USER bị từ chối 403")
    void testUpdateRoleForbiddenForUser() throws Exception {
        AdminUserDtos.UpdateRoleRequest req = new AdminUserDtos.UpdateRoleRequest("STAFF");
        mockMvc.perform(patch("/api/admin/users/1/role")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    // ─────────────── 200/201: ADMIN thành công ───────────────

    @Test
    @WithMockUser(username = "admin@lib.vn", roles = "ADMIN")
    @DisplayName("GET /api/admin/users - ADMIN xem danh sách thành công 200")
    void testListUsersSuccessForAdmin() throws Exception {
        when(adminUserService.listUsers(isNull(), isNull(), isNull(), anyInt(), anyInt()))
                .thenReturn(new PageImpl<>(List.of(sampleUser(1L, "STAFF"), sampleUser(2L, "LIBRARIAN"))));

        mockMvc.perform(get("/api/admin/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.totalElements").value(2));
    }

    @Test
    @WithMockUser(username = "admin@lib.vn", roles = "ADMIN")
    @DisplayName("GET /api/admin/users/{id} - ADMIN xem chi tiết thành công 200")
    void testGetUserSuccessForAdmin() throws Exception {
        when(adminUserService.getUser(1L)).thenReturn(sampleUser(1L, "STAFF"));

        mockMvc.perform(get("/api/admin/users/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.role").value("STAFF"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist()); // Không được lộ passwordHash
    }

    @Test
    @WithMockUser(username = "admin@lib.vn", roles = "ADMIN")
    @DisplayName("POST /api/admin/users - ADMIN tạo tài khoản STAFF thành công 201")
    void testCreateStaffSuccessForAdmin() throws Exception {
        AdminUserDtos.CreateStaffRequest req = new AdminUserDtos.CreateStaffRequest(
                "newstaff@lib.vn", "Nhân Viên Mới", "securePass1", "STAFF", "0901234567", null, null
        );
        when(adminUserService.createStaff(any())).thenReturn(sampleUser(10L, "STAFF"));

        mockMvc.perform(post("/api/admin/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("STAFF"));
    }

    @Test
    @WithMockUser(username = "admin@lib.vn", roles = "ADMIN")
    @DisplayName("PATCH /api/admin/users/{id}/role - ADMIN thay đổi vai trò thành công 200")
    void testUpdateRoleSuccessForAdmin() throws Exception {
        AdminUserDtos.UpdateRoleRequest req = new AdminUserDtos.UpdateRoleRequest("LIBRARIAN");
        when(adminUserService.updateRole(eq(1L), any())).thenReturn(sampleUser(1L, "LIBRARIAN"));

        mockMvc.perform(patch("/api/admin/users/1/role")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("LIBRARIAN"));
    }

    @Test
    @WithMockUser(username = "admin@lib.vn", roles = "ADMIN")
    @DisplayName("PATCH /api/admin/users/{id}/active - ADMIN khoá tài khoản thành công 200")
    void testSetActiveSuccessForAdmin() throws Exception {
        AdminUserDtos.SetActiveRequest req = new AdminUserDtos.SetActiveRequest(false);
        AdminUserDtos.UserResponse lockedUser = new AdminUserDtos.UserResponse(
                5L, "user@lib.vn", "Người Dùng", "USER",
                false, true, null, null, null, null,
                null, Instant.now(), Instant.now()
        );
        when(adminUserService.setActive(eq(5L), any())).thenReturn(lockedUser);

        mockMvc.perform(patch("/api/admin/users/5/active")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));
    }

    @Test
    @WithMockUser(username = "admin@lib.vn", roles = "ADMIN")
    @DisplayName("PATCH /api/admin/users/{id}/reset-password - ADMIN đặt lại mật khẩu 204")
    void testResetPasswordSuccessForAdmin() throws Exception {
        AdminUserDtos.ResetPasswordRequest req = new AdminUserDtos.ResetPasswordRequest("newSecurePass1");
        doNothing().when(adminUserService).resetPassword(anyLong(), any());

        mockMvc.perform(patch("/api/admin/users/1/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isNoContent());
    }

    @Test
    @WithMockUser(username = "admin@lib.vn", roles = "ADMIN")
    @DisplayName("GET /api/admin/users - Lọc theo role=STAFF trả về 200")
    void testListUsersFilterByRole() throws Exception {
        when(adminUserService.listUsers(isNull(), eq("STAFF"), isNull(), anyInt(), anyInt()))
                .thenReturn(new PageImpl<>(List.of(sampleUser(1L, "STAFF"))));

        mockMvc.perform(get("/api/admin/users").param("role", "STAFF"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].role").value("STAFF"));
    }
}
