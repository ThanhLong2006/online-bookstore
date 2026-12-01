package com.example.app.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;

@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "app.library")
public class LibraryProperties {

    /** Số ngày mượn mặc định cho mỗi phiếu mượn */
    private int defaultBorrowDays = 14;

    /** Mức phạt quá hạn mỗi ngày trên từng cuốn sách (VNĐ) */
    private BigDecimal overdueFinePerDay = BigDecimal.valueOf(5000);

    /** Mức đền bù mặc định khi sách mất/hỏng nếu sách chưa có giá (VNĐ) */
    private BigDecimal defaultCompensationFee = BigDecimal.valueOf(100000);
}
