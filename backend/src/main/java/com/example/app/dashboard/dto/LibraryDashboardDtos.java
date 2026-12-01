package com.example.app.dashboard.dto;

import java.math.BigDecimal;

public class LibraryDashboardDtos {

    public record DashboardStatsResponse(
            long totalBooks,
            long totalCopies,
            long availableCopies,
            long borrowedCopies,
            long overdueBorrowings,
            BigDecimal unpaidFines,
            BigDecimal paidFines,
            long totalReaders,
            long activeBorrowings
    ) {}
}
