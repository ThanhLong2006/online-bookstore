package com.example.app.loan.scheduler;

import com.example.app.loan.service.LoanService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Job định kỳ tự động quét và đánh dấu các phiếu mượn quá hạn mỗi ngày lúc 00:01 (Asia/Ho_Chi_Minh).
 * Tái sử dụng hoàn toàn nghiệp vụ hiện có trong {@link LoanService#markOverdueLoans()}.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        name = "app.library.overdue-job.enabled",
        havingValue = "true",
        matchIfMissing = true
)
public class OverdueLoanScheduler {

    private final LoanService loanService;

    @Value("${app.library.overdue-job.zone:Asia/Ho_Chi_Minh}")
    private String timeZone = "Asia/Ho_Chi_Minh";

    private final AtomicBoolean running = new AtomicBoolean(false);

    /**
     * Chạy tự động lúc 00:01 mỗi ngày theo múi giờ Asia/Ho_Chi_Minh.
     */
    @Scheduled(
            cron = "${app.library.overdue-job.cron:0 1 0 * * *}",
            zone = "${app.library.overdue-job.zone:Asia/Ho_Chi_Minh}"
    )
    public void markOverdueLoansDaily() {
        if (!running.compareAndSet(false, true)) {
            log.warn("[OverdueLoanScheduler] Bỏ qua lần chạy này vì job trước đó vẫn đang xử lý");
            return;
        }

        Instant startInstant = Instant.now();
        ZonedDateTime startTime = ZonedDateTime.ofInstant(startInstant, resolveZone());
        log.info("[OverdueLoanScheduler] Bắt đầu kiểm tra phiếu mượn quá hạn lúc {}", startTime);

        try {
            int updatedCount = loanService.markOverdueLoans();
            Instant endInstant = Instant.now();
            ZonedDateTime endTime = ZonedDateTime.ofInstant(endInstant, resolveZone());
            long durationMs = Duration.between(startInstant, endInstant).toMillis();

            log.info("[OverdueLoanScheduler] Hoàn thành lúc {} ({} ms) - Số phiếu cập nhật quá hạn: {}",
                    endTime, durationMs, updatedCount);
        } catch (Exception ex) {
            Instant endInstant = Instant.now();
            ZonedDateTime endTime = ZonedDateTime.ofInstant(endInstant, resolveZone());
            long durationMs = Duration.between(startInstant, endInstant).toMillis();

            log.error("[OverdueLoanScheduler] Lỗi khi đánh dấu phiếu mượn quá hạn lúc {} ({} ms): {}",
                    endTime, durationMs, ex.getMessage(), ex);
        } finally {
            running.set(false);
        }
    }

    private ZoneId resolveZone() {
        try {
            return ZoneId.of(timeZone);
        } catch (Exception e) {
            return ZoneId.of("Asia/Ho_Chi_Minh");
        }
    }
}
