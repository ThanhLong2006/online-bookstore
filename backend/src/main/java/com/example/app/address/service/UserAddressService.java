package com.example.app.address.service;

import com.example.app.address.dto.AddressDtos;
import com.example.app.address.entity.UserAddress;
import com.example.app.address.repository.UserAddressRepository;
import com.example.app.common.exception.AppException;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserAddressService {
    private final UserAddressRepository addressRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<AddressDtos.AddressResponse> getMyAddresses(String email) {
        User user = getUser(email);
        return addressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AddressDtos.AddressResponse getById(String email, Long addressId) {
        User user = getUser(email);
        UserAddress address = addressRepository.findByIdAndUserId(addressId, user.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy địa chỉ"));
        return toResponse(address);
    }

    @Transactional
    public AddressDtos.AddressResponse create(String email, AddressDtos.AddressRequest req) {
        User user = getUser(email);
        long count = addressRepository.countByUserId(user.getId());

        boolean isDefault = Boolean.TRUE.equals(req.isDefault()) || count == 0;
        if (isDefault) {
            addressRepository.resetDefaultByUserId(user.getId());
        }

        UserAddress address = UserAddress.builder()
                .user(user)
                .fullName(req.fullName().trim())
                .phone(req.phone().trim())
                .addressLine(req.addressLine().trim())
                .ward(req.ward())
                .district(req.district())
                .province(req.province().trim())
                .postalCode(req.postalCode())
                .isDefault(isDefault)
                .build();

        return toResponse(addressRepository.save(address));
    }

    @Transactional
    public AddressDtos.AddressResponse update(String email, Long addressId, AddressDtos.AddressRequest req) {
        User user = getUser(email);
        UserAddress address = addressRepository.findByIdAndUserId(addressId, user.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy địa chỉ"));

        if (Boolean.TRUE.equals(req.isDefault()) && !Boolean.TRUE.equals(address.getIsDefault())) {
            addressRepository.resetDefaultByUserId(user.getId());
            address.setIsDefault(true);
        }

        address.setFullName(req.fullName().trim());
        address.setPhone(req.phone().trim());
        address.setAddressLine(req.addressLine().trim());
        address.setWard(req.ward());
        address.setDistrict(req.district());
        address.setProvince(req.province().trim());
        address.setPostalCode(req.postalCode());

        return toResponse(address);
    }

    @Transactional
    public AddressDtos.AddressResponse setDefault(String email, Long addressId) {
        User user = getUser(email);
        UserAddress address = addressRepository.findByIdAndUserId(addressId, user.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy địa chỉ"));

        addressRepository.resetDefaultByUserId(user.getId());
        address.setIsDefault(true);
        return toResponse(address);
    }

    @Transactional
    public void delete(String email, Long addressId) {
        User user = getUser(email);
        UserAddress address = addressRepository.findByIdAndUserId(addressId, user.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy địa chỉ"));

        boolean wasDefault = Boolean.TRUE.equals(address.getIsDefault());
        addressRepository.delete(address);

        // If default was deleted, promote another address to default if exists
        if (wasDefault) {
            List<UserAddress> remaining = addressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(user.getId());
            if (!remaining.isEmpty()) {
                remaining.get(0).setIsDefault(true);
            }
        }
    }

    private User getUser(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng"));
    }

    public AddressDtos.AddressResponse toResponse(UserAddress a) {
        return new AddressDtos.AddressResponse(
                a.getId(),
                a.getFullName(),
                a.getPhone(),
                a.getAddressLine(),
                a.getWard(),
                a.getDistrict(),
                a.getProvince(),
                a.getPostalCode(),
                a.getIsDefault(),
                a.getCreatedAt(),
                a.getUpdatedAt()
        );
    }
}
