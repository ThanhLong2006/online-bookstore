package com.example.app.loan.scheduler;

import com.example.app.config.SchedulingConfig;
import com.example.app.loan.service.LoanService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.scheduling.support.CronExpression;

import java.lang.reflect.Method;
import java.time.ZoneId;
import java.time.ZonedDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OverdueLoanSchedulerTest {

    @Mock
    private LoanService loanService;

    @InjectMocks
    private OverdueLoanScheduler scheduler;

    @Test
    @DisplayName("Job gọi đúng LoanService.markOverdueLoans() khi chạy")
    void testSchedulerCallsLoanService() {
        when(loanService.markOverdueLoans()).thenReturn(3);

        scheduler.markOverdueLoansDaily();

        verify(loanService, times(1)).markOverdueLoans();
    }

    @Test
    @DisplayName("Xử lý lỗi khi LoanService gặp exception - không ném ngoại lệ ra ngoài")
    void testSchedulerHandlesExceptionGracefully() {
        when(loanService.markOverdueLoans()).thenThrow(new RuntimeException("Database connection timeout"));

        assertThatCode(() -> scheduler.markOverdueLoansDaily())
                .doesNotThrowAnyException();

        verify(loanService, times(1)).markOverdueLoans();

        // Sau khi lỗi và finally reset cờ running, lần chạy tiếp theo vẫn hoạt động bình thường
        reset(loanService);
        when(loanService.markOverdueLoans()).thenReturn(1);
        assertThatCode(() -> scheduler.markOverdueLoansDaily())
                .doesNotThrowAnyException();
        verify(loanService, times(1)).markOverdueLoans();
    }

    @Test
    @DisplayName("Kiểm tra annotation @Scheduled có cron 0 1 0 * * * và zone Asia/Ho_Chi_Minh")
    void testScheduledAnnotationCronAndZone() throws NoSuchMethodException {
        Method method = OverdueLoanScheduler.class.getMethod("markOverdueLoansDaily");
        Scheduled scheduled = method.getAnnotation(Scheduled.class);

        assertThat(scheduled).isNotNull();
        assertThat(scheduled.cron()).contains("0 1 0 * * *");
        assertThat(scheduled.zone()).contains("Asia/Ho_Chi_Minh");

        // Kiểm tra biểu thức cron hợp lệ và tính thời điểm chạy tiếp theo lúc 00:01 Asia/Ho_Chi_Minh
        CronExpression cron = CronExpression.parse("0 1 0 * * *");
        ZoneId vnZone = ZoneId.of("Asia/Ho_Chi_Minh");
        ZonedDateTime beforeMidnight = ZonedDateTime.of(2026, 11, 30, 23, 59, 0, 0, vnZone);
        ZonedDateTime nextRun = cron.next(beforeMidnight);

        assertThat(nextRun).isEqualTo(ZonedDateTime.of(2026, 12, 1, 0, 1, 0, 0, vnZone));
    }

    @Test
    @DisplayName("Cấu hình app.library.overdue-job.enabled=false tắt hoàn toàn SchedulingConfig và OverdueLoanScheduler")
    void testJobCanBeDisabledByProperty() {
        ApplicationContextRunner contextRunner = new ApplicationContextRunner()
                .withBean(LoanService.class, () -> mock(LoanService.class))
                .withUserConfiguration(SchedulingConfig.class, OverdueLoanScheduler.class);

        // Mặc định: bật
        contextRunner.run(ctx -> {
            assertThat(ctx).hasSingleBean(SchedulingConfig.class);
            assertThat(ctx).hasSingleBean(OverdueLoanScheduler.class);
        });

        // Khi enabled=false: tắt
        contextRunner.withPropertyValues("app.library.overdue-job.enabled=false")
                .run(ctx -> {
                    assertThat(ctx).doesNotHaveBean(SchedulingConfig.class);
                    assertThat(ctx).doesNotHaveBean(OverdueLoanScheduler.class);
                });
    }
}
