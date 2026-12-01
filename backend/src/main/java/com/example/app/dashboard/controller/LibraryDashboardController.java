package com.example.app.dashboard.controller;

import com.example.app.dashboard.dto.LibraryDashboardDtos;
import com.example.app.dashboard.service.LibraryDashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/library/dashboard")
@RequiredArgsConstructor
public class LibraryDashboardController {

    private final LibraryDashboardService dashboardService;

    /** GET /api/library/dashboard/stats — Thống kê tổng quan thư viện (ADMIN, STAFF, LIBRARIAN) */
    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','LIBRARIAN')")
    public ResponseEntity<LibraryDashboardDtos.DashboardStatsResponse> getStats() {
        return ResponseEntity.ok(dashboardService.getStats());
    }
}
