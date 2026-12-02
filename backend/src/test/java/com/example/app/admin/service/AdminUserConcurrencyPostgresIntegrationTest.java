package com.example.app.admin.service;

import com.example.app.admin.dto.AdminUserDtos;
import com.example.app.common.exception.AppException;
import com.example.app.user.entity.Role;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@EnabledIfEnvironmentVariable(
        named = "ADMIN_TEST_JDBC_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1):\\d+/library_admin_test"
)
@SpringBootTest(properties = "app.library.overdue-job.enabled=false")
class AdminUserConcurrencyPostgresIntegrationTest {

    @Autowired private AdminUserService adminUserService;
    @Autowired private UserRepository userRepository;

    private final List<Long> testUserIds = new ArrayList<>();

    @DynamicPropertySource
    static void configureDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", AdminUserConcurrencyPostgresIntegrationTest::safeJdbcUrl);
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
        registry.add("spring.datasource.username", () -> System.getenv("ADMIN_TEST_DB_USERNAME"));
        registry.add("spring.datasource.password", () -> System.getenv("ADMIN_TEST_DB_PASSWORD"));
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "update");
    }

    @AfterEach
    void removeOnlyUsersCreatedByThisTest() {
        userRepository.deleteAllById(testUserIds);
        userRepository.flush();
        testUserIds.clear();
    }

    @Test
    @Timeout(45)
    void concurrentDeactivationAndDemotionCannotRemoveBothActiveAdmins() throws Exception {
        User firstAdmin = createUser(Role.ADMIN, true);
        User secondAdmin = createUser(Role.ADMIN, true);

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<AppException> deactivate = executor.submit(() ->
                    attemptAfterBarrier(ready, start, () ->
                            adminUserService.setActive(
                                    firstAdmin.getId(), new AdminUserDtos.SetActiveRequest(false))));
            Future<AppException> demote = executor.submit(() ->
                    attemptAfterBarrier(ready, start, () ->
                            adminUserService.updateRole(
                                    secondAdmin.getId(), new AdminUserDtos.UpdateRoleRequest("STAFF"))));

            assertThat(ready.await(10, TimeUnit.SECONDS)).isTrue();
            start.countDown();

            AppException deactivateFailure = deactivate.get(25, TimeUnit.SECONDS);
            AppException demoteFailure = demote.get(25, TimeUnit.SECONDS);
            assertThat((deactivateFailure == null ? 1 : 0) + (demoteFailure == null ? 1 : 0)).isEqualTo(1);
            AppException rejected = deactivateFailure == null ? demoteFailure : deactivateFailure;
            assertThat(rejected).isNotNull();
            assertThat(rejected.getStatus()).isEqualTo(org.springframework.http.HttpStatus.CONFLICT);
            assertThat(userRepository.countByRoleAndActiveTrue(Role.ADMIN)).isEqualTo(1);
        } finally {
            start.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    @Timeout(30)
    void inactiveAdminDoesNotPermitDemotingOrDeactivatingTheLastActiveAdmin() {
        User activeAdmin = createUser(Role.ADMIN, true);
        User inactiveAdmin = createUser(Role.ADMIN, false);

        assertThatThrownBy(() -> adminUserService.updateRole(
                activeAdmin.getId(), new AdminUserDtos.UpdateRoleRequest("STAFF")))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", org.springframework.http.HttpStatus.CONFLICT);
        assertThatThrownBy(() -> adminUserService.setActive(
                activeAdmin.getId(), new AdminUserDtos.SetActiveRequest(false)))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", org.springframework.http.HttpStatus.CONFLICT);

        AdminUserDtos.UserResponse demotedInactiveAdmin = adminUserService.updateRole(
                inactiveAdmin.getId(), new AdminUserDtos.UpdateRoleRequest("STAFF"));
        assertThat(demotedInactiveAdmin.role()).isEqualTo("STAFF");
        assertThat(userRepository.countByRoleAndActiveTrue(Role.ADMIN)).isEqualTo(1);
    }

    @Test
    @Timeout(45)
    void promotionConcurrentWithDeactivationPreservesActiveAdminAndCompletes() throws Exception {
        User firstAdmin = createUser(Role.ADMIN, true);
        createUser(Role.ADMIN, true);
        User promotedUser = createUser(Role.USER, true);

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<?> promotion = executor.submit(() -> {
                awaitBarrier(ready, start);
                return adminUserService.updateRole(
                        promotedUser.getId(), new AdminUserDtos.UpdateRoleRequest("ADMIN"));
            });
            Future<?> deactivation = executor.submit(() -> {
                awaitBarrier(ready, start);
                return adminUserService.setActive(
                        firstAdmin.getId(), new AdminUserDtos.SetActiveRequest(false));
            });

            assertThat(ready.await(10, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            promotion.get(25, TimeUnit.SECONDS);
            deactivation.get(25, TimeUnit.SECONDS);

            assertThat(userRepository.countByRoleAndActiveTrue(Role.ADMIN)).isEqualTo(2);
        } finally {
            start.countDown();
            executor.shutdownNow();
        }
    }

    private AppException attemptAfterBarrier(
            CountDownLatch ready, CountDownLatch start, Runnable operation) throws InterruptedException {
        awaitBarrier(ready, start);
        try {
            operation.run();
            return null;
        } catch (AppException exception) {
            return exception;
        }
    }

    private void awaitBarrier(CountDownLatch ready, CountDownLatch start) throws InterruptedException {
        ready.countDown();
        if (!start.await(10, TimeUnit.SECONDS)) {
            throw new IllegalStateException("Timed out waiting to start concurrent ADMIN mutation");
        }
    }

    private User createUser(Role role, boolean active) {
        String suffix = UUID.randomUUID().toString();
        User user = User.builder()
                .email("m4b-admin-" + suffix + "@test.local")
                .fullName("M4B Admin Test")
                .passwordHash("not-used-by-integration-test")
                .role(role)
                .active(active)
                .emailVerified(true)
                .build();
        User saved = userRepository.saveAndFlush(user);
        testUserIds.add(saved.getId());
        return saved;
    }

    private static String safeJdbcUrl() {
        String url = System.getenv("ADMIN_TEST_JDBC_URL");
        if (url == null || !url.matches(
                "(?i)jdbc:postgresql://(localhost|127\\.0\\.0\\.1):\\d+/library_admin_test")) {
            throw new IllegalStateException(
                    "ADMIN_TEST_JDBC_URL must point to the isolated local library_admin_test database");
        }
        return url;
    }
}
