package com.example.app.address.controller;

import com.example.app.address.dto.AddressDtos;
import com.example.app.address.service.UserAddressService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/user/addresses")
@RequiredArgsConstructor
public class UserAddressController {
    private final UserAddressService addressService;

    @GetMapping
    public ResponseEntity<List<AddressDtos.AddressResponse>> getMyAddresses(Authentication auth) {
        return ResponseEntity.ok(addressService.getMyAddresses(auth.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AddressDtos.AddressResponse> getById(Authentication auth, @PathVariable Long id) {
        return ResponseEntity.ok(addressService.getById(auth.getName(), id));
    }

    @PostMapping
    public ResponseEntity<AddressDtos.AddressResponse> create(
            Authentication auth,
            @Valid @RequestBody AddressDtos.AddressRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(addressService.create(auth.getName(), req));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AddressDtos.AddressResponse> update(
            Authentication auth,
            @PathVariable Long id,
            @Valid @RequestBody AddressDtos.AddressRequest req
    ) {
        return ResponseEntity.ok(addressService.update(auth.getName(), id, req));
    }

    @PutMapping("/{id}/default")
    public ResponseEntity<AddressDtos.AddressResponse> setDefault(Authentication auth, @PathVariable Long id) {
        return ResponseEntity.ok(addressService.setDefault(auth.getName(), id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(Authentication auth, @PathVariable Long id) {
        addressService.delete(auth.getName(), id);
        return ResponseEntity.noContent().build();
    }
}
