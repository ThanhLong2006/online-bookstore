package com.example.app.address.controller;

import com.example.app.address.dto.AddressDtos;
import com.example.app.address.service.UserAddressService;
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
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class UserAddressControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private UserAddressService addressService;

    @Test
    @DisplayName("GET /api/user/addresses - Chưa đăng nhập trả về 401 Unauthorized")
    void testGetAddressesUnauthenticated() throws Exception {
        mockMvc.perform(get("/api/user/addresses"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("GET /api/user/addresses - Đã đăng nhập lấy danh sách địa chỉ thành công 200 OK")
    void testGetAddressesAuthenticated() throws Exception {
        AddressDtos.AddressResponse address = new AddressDtos.AddressResponse(
                1L, "Nguyen Van A", "0901234567", "123 Nguyen Hue", "Ben Nghe", "Quan 1",
                "TP.HCM", "70000", true, Instant.now(), Instant.now()
        );

        when(addressService.getMyAddresses("user@test.com")).thenReturn(List.of(address));

        mockMvc.perform(get("/api/user/addresses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].fullName").value("Nguyen Van A"));
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("POST /api/user/addresses - Tạo địa chỉ mới thành công 201 Created")
    void testCreateAddressSuccess() throws Exception {
        AddressDtos.AddressRequest req = new AddressDtos.AddressRequest(
                "Nguyen Van A", "0901234567", "123 Nguyen Hue", "Ben Nghe", "Quan 1",
                "TP.HCM", "70000", true
        );

        AddressDtos.AddressResponse res = new AddressDtos.AddressResponse(
                1L, "Nguyen Van A", "0901234567", "123 Nguyen Hue", "Ben Nghe", "Quan 1",
                "TP.HCM", "70000", true, Instant.now(), Instant.now()
        );

        when(addressService.create(eq("user@test.com"), any())).thenReturn(res);

        mockMvc.perform(post("/api/user/addresses")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1L));
    }
}
