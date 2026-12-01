package com.example.app.address.service;

import com.example.app.address.dto.AddressDtos;
import com.example.app.address.entity.UserAddress;
import com.example.app.address.repository.UserAddressRepository;
import com.example.app.common.exception.AppException;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserAddressServiceTest {

    @Mock
    private UserAddressRepository addressRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private UserAddressService addressService;

    private User sampleUser;
    private UserAddress sampleAddress;

    @BeforeEach
    void setUp() {
        sampleUser = User.builder().id(1L).email("user@test.com").fullName("Nguyen Van A").build();
        sampleAddress = UserAddress.builder()
                .id(10L)
                .user(sampleUser)
                .fullName("Nguyen Van A")
                .phone("0912345678")
                .addressLine("123 Nguyen Hue")
                .ward("Ben Nghe")
                .district("Quan 1")
                .province("TP.HCM")
                .isDefault(true)
                .build();
    }

    @Test
    @DisplayName("getMyAddresses() - Lấy danh sách địa chỉ của user")
    void testGetMyAddresses() {
        when(userRepository.findByEmailIgnoreCase("user@test.com")).thenReturn(Optional.of(sampleUser));
        when(addressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(1L)).thenReturn(List.of(sampleAddress));

        List<AddressDtos.AddressResponse> list = addressService.getMyAddresses("user@test.com");

        assertThat(list).hasSize(1);
        assertThat(list.get(0).addressLine()).isEqualTo("123 Nguyen Hue");
        assertThat(list.get(0).isDefault()).isTrue();
    }

    @Test
    @DisplayName("create() - Địa chỉ đầu tiên tự động thành mặc định")
    void testCreateFirstAddressBecomesDefault() {
        when(userRepository.findByEmailIgnoreCase("user@test.com")).thenReturn(Optional.of(sampleUser));
        when(addressRepository.countByUserId(1L)).thenReturn(0L);
        when(addressRepository.save(any(UserAddress.class))).thenAnswer(inv -> {
            UserAddress a = inv.getArgument(0);
            a.setId(10L);
            return a;
        });

        AddressDtos.AddressRequest req = new AddressDtos.AddressRequest(
                "Nguyen Van A", "0912345678", "123 Nguyen Hue", "Ben Nghe", "Quan 1", "TP.HCM", null, false
        );

        AddressDtos.AddressResponse res = addressService.create("user@test.com", req);

        assertThat(res.id()).isEqualTo(10L);
        assertThat(res.isDefault()).isTrue(); // automatically promoted to default because count == 0
    }

    @Test
    @DisplayName("setDefault() - Đặt địa chỉ làm mặc định")
    void testSetDefault() {
        when(userRepository.findByEmailIgnoreCase("user@test.com")).thenReturn(Optional.of(sampleUser));
        when(addressRepository.findByIdAndUserId(10L, 1L)).thenReturn(Optional.of(sampleAddress));

        AddressDtos.AddressResponse res = addressService.setDefault("user@test.com", 10L);

        assertThat(res.isDefault()).isTrue();
        verify(addressRepository).resetDefaultByUserId(1L);
    }

    @Test
    @DisplayName("delete() - Xóa địa chỉ thành công")
    void testDeleteAddress() {
        when(userRepository.findByEmailIgnoreCase("user@test.com")).thenReturn(Optional.of(sampleUser));
        when(addressRepository.findByIdAndUserId(10L, 1L)).thenReturn(Optional.of(sampleAddress));

        addressService.delete("user@test.com", 10L);

        verify(addressRepository).delete(sampleAddress);
    }
}
