package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.report.BookingStatusCountResponse;
import com.rodage.bakesync.dto.report.LowStockResponse;
import com.rodage.bakesync.dto.report.OrderStatusCountResponse;
import com.rodage.bakesync.dto.report.ReportBundleResponse;
import com.rodage.bakesync.dto.report.ReportSummaryResponse;
import com.rodage.bakesync.dto.report.SalesPointResponse;
import com.rodage.bakesync.service.ReportService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/summary")
    public ResponseEntity<ReportSummaryResponse> summary() {
        return ResponseEntity.ok(reportService.summary());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/sales")
    public ResponseEntity<List<SalesPointResponse>> sales() {
        return ResponseEntity.ok(reportService.salesByDay());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/orders-by-status")
    public ResponseEntity<List<OrderStatusCountResponse>> ordersByStatus() {
        return ResponseEntity.ok(reportService.ordersByStatus());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/bookings-by-status")
    public ResponseEntity<List<BookingStatusCountResponse>> bookingsByStatus() {
        return ResponseEntity.ok(reportService.bookingsByStatus());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/low-stock")
    public ResponseEntity<List<LowStockResponse>> lowStock() {
        return ResponseEntity.ok(reportService.lowStock());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/bundle")
    public ResponseEntity<ReportBundleResponse> bundle() {
        return ResponseEntity.ok(reportService.bundle());
    }
}
