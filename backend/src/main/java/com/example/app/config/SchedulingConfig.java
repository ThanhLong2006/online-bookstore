package com.example.app.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Bật Spring Scheduling khi app.library.overdue-job.enabled=true (mặc định bật).
 * Có thể tắt hoàn toàn bằng biến môi trường LIBRARY_OVERDUE_JOB_ENABLED=false.
 */
@Configuration
@EnableScheduling
@ConditionalOnProperty(
        name = "app.library.overdue-job.enabled",
        havingValue = "true",
        matchIfMissing = true
)
public class SchedulingConfig {
}
