package com.example.app.security;

import org.springframework.security.core.Authentication;

import java.util.Set;

public final class CatalogAccess {
    private static final Set<String> MANAGEMENT_ROLES = Set.of(
            "ROLE_ADMIN", "ROLE_STAFF", "ROLE_LIBRARIAN"
    );

    private CatalogAccess() {
    }

    public static boolean canManageCatalog(Authentication authentication) {
        return authentication != null
                && authentication.getAuthorities().stream()
                .anyMatch(authority -> MANAGEMENT_ROLES.contains(authority.getAuthority()));
    }
}
