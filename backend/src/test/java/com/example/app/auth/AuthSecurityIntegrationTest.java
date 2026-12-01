package com.example.app.auth;

import com.example.app.admin.service.AdminUserService;
import com.example.app.copy.service.BookCopyService;
import com.example.app.security.JwtService;
import com.example.app.token.entity.RefreshToken;
import com.example.app.token.repository.RefreshTokenRepository;
import com.example.app.user.entity.Role;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:auth-security-tests;MODE=PostgreSQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.jwt.secret=test-secret-key-at-least-64-bytes-long-for-hs512-signature-verification-ok",
        "app.jwt.access-token-minutes=15",
        "app.jwt.refresh-token-days=7",
        "app.jwt.issuer=online-bookstore-api",
        "app.frontend-url=http://localhost:5173",
        "app.cookie.secure=false",
        "app.rate-limit.capacity=1000",
        "app.rate-limit.refill-per-minute=1000"
})
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class AuthSecurityIntegrationTest {

    private static final String JWT_SECRET =
            "test-secret-key-at-least-64-bytes-long-for-hs512-signature-verification-ok";
    private static final String JWT_ISSUER = "online-bookstore-api";

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private UserRepository userRepository;
    @Autowired private RefreshTokenRepository refreshTokenRepository;

    @MockBean private BookCopyService bookCopyService;
    @MockBean private AdminUserService adminUserService;

    @BeforeEach
    void stubReadOnlyRoleEndpoints() {
        when(bookCopyService.getAll(any(), any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));
        when(adminUserService.listUsers(isNull(), isNull(), isNull(), anyInt(), anyInt()))
                .thenReturn(new PageImpl<>(List.of()));
    }

    @Test
    void activeUserCanUseValidAccessToken() throws Exception {
        User user = createUser(true);

        mockMvc.perform(get("/api/auth/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("USER"));
    }

    @Test
    void inactiveUserCannotUseExistingAccessToken() throws Exception {
        User user = createUser(false);

        mockMvc.perform(get("/api/auth/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken(user)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void inactiveUserCannotRefreshAndRefreshTokenIsRevoked() throws Exception {
        User user = createUser(false);
        RefreshToken refreshToken = createRefreshToken(user, Instant.now().plusSeconds(600));

        mockMvc.perform(post("/api/auth/refresh-token")
                        .cookie(new Cookie("refresh_token", refreshToken.getToken())))
                .andExpect(status().isUnauthorized());

        org.assertj.core.api.Assertions.assertThat(findRefreshToken(refreshToken).isRevoked()).isTrue();
    }

    @Test
    void activeUserCanRefreshAndOldRefreshTokenIsRotated() throws Exception {
        User user = createUser(true);
        RefreshToken refreshToken = createRefreshToken(user, Instant.now().plusSeconds(600));

        mockMvc.perform(post("/api/auth/refresh-token")
                        .cookie(new Cookie("refresh_token", refreshToken.getToken())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());

        org.assertj.core.api.Assertions.assertThat(findRefreshToken(refreshToken).isRevoked()).isTrue();
    }

    @Test
    void logoutWithValidAccessTokenRevokesItsRefreshTokenAndClearsCookie() throws Exception {
        User user = createUser(true);
        RefreshToken refreshToken = createRefreshToken(user, Instant.now().plusSeconds(600));

        mockMvc.perform(post("/api/auth/logout")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken(user))
                        .cookie(new Cookie("refresh_token", refreshToken.getToken())))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("Max-Age=0")));

        org.assertj.core.api.Assertions.assertThat(findRefreshToken(refreshToken).isRevoked()).isTrue();
    }

    @Test
    void logoutWithExpiredAccessTokenRevokesCookieRefreshTokenAndClearsCookie() throws Exception {
        User user = createUser(true);
        RefreshToken refreshToken = createRefreshToken(user, Instant.now().plusSeconds(600));

        mockMvc.perform(post("/api/auth/logout")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expiredAccessToken(user))
                        .cookie(new Cookie("refresh_token", refreshToken.getToken())))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("Max-Age=0")));

        org.assertj.core.api.Assertions.assertThat(findRefreshToken(refreshToken).isRevoked()).isTrue();
    }

    @Test
    void authenticatedUserCannotRevokeAnotherUsersRefreshToken() throws Exception {
        User requester = createUser(true);
        User tokenOwner = createUser(true);
        RefreshToken refreshToken = createRefreshToken(tokenOwner, Instant.now().plusSeconds(600));

        mockMvc.perform(post("/api/auth/logout")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken(requester))
                        .cookie(new Cookie("refresh_token", refreshToken.getToken())))
                .andExpect(status().isForbidden());

        org.assertj.core.api.Assertions.assertThat(findRefreshToken(refreshToken).isRevoked()).isFalse();
    }

    @Test
    void expiredRefreshTokenReturnsUnauthorizedAndPersistsRevocation() throws Exception {
        User user = createUser(true);
        RefreshToken refreshToken = createRefreshToken(user, Instant.now().minusSeconds(60));

        mockMvc.perform(post("/api/auth/refresh-token")
                        .cookie(new Cookie("refresh_token", refreshToken.getToken())))
                .andExpect(status().isUnauthorized());

        org.assertj.core.api.Assertions.assertThat(findRefreshToken(refreshToken).isRevoked()).isTrue();
    }

    @Test
    void invalidRefreshTokenCannotCreateSession() throws Exception {
        long countBefore = refreshTokenRepository.count();

        mockMvc.perform(post("/api/auth/refresh-token")
                        .cookie(new Cookie("refresh_token", "not-a-valid-refresh-token")))
                .andExpect(status().isUnauthorized());

        org.assertj.core.api.Assertions.assertThat(refreshTokenRepository.count()).isEqualTo(countBefore);
    }

    @Test
    void staffRolesKeepTheirExistingAccessBoundaries() throws Exception {
        mockMvc.perform(get("/api/book-copies").with(user("user").roles("USER")))
                .andExpect(status().isForbidden());

        for (String role : List.of("STAFF", "LIBRARIAN", "ADMIN")) {
            mockMvc.perform(get("/api/book-copies").with(user(role.toLowerCase()).roles(role)))
                    .andExpect(status().isOk());

            var adminUsersRequest = get("/api/admin/users")
                    .with(user(role.toLowerCase()).roles(role));
            if ("ADMIN".equals(role)) {
                mockMvc.perform(adminUsersRequest).andExpect(status().isOk());
            } else {
                mockMvc.perform(adminUsersRequest).andExpect(status().isForbidden());
            }
        }
    }

    private User createUser(boolean active) {
        String email = "auth-" + UUID.randomUUID() + "@test.local";
        return userRepository.save(User.builder()
                .email(email)
                .fullName("Authentication Test")
                .passwordHash("unused-test-hash")
                .role(Role.USER)
                .emailVerified(true)
                .active(active)
                .build());
    }

    private RefreshToken createRefreshToken(User user, Instant expiresAt) {
        return refreshTokenRepository.save(RefreshToken.builder()
                .token("refresh-" + UUID.randomUUID())
                .user(user)
                .expiresAt(expiresAt)
                .revoked(false)
                .build());
    }

    private RefreshToken findRefreshToken(RefreshToken token) {
        return refreshTokenRepository.findById(token.getId()).orElseThrow();
    }

    private String accessToken(User user) {
        return jwtService.generateAccessToken(user.getEmail(), Map.of(
                "role", user.getRole().name(),
                "uid", user.getId()
        ));
    }

    private String expiredAccessToken(User user) throws Exception {
        byte[] rawKey = MessageDigest.getInstance("SHA-512")
                .digest(JWT_SECRET.getBytes(StandardCharsets.UTF_8));
        SecretKey key = Keys.hmacShaKeyFor(rawKey);
        Instant issuedAt = Instant.now().minusSeconds(120);
        return Jwts.builder()
                .issuer(JWT_ISSUER)
                .subject(user.getEmail())
                .issuedAt(Date.from(issuedAt))
                .expiration(Date.from(issuedAt.minusSeconds(60)))
                .signWith(key, Jwts.SIG.HS512)
                .compact();
    }
}
