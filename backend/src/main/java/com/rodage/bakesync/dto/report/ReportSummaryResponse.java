package com.rodage.bakesync.dto.report;

import java.math.BigDecimal;

public record ReportSummaryResponse(
        long totalOrders,
        long totalCustomers,
        long totalProducts,
        long activeProducts,
        long pendingBookings,
        long lowStockVariants,
        BigDecimal totalRevenue,
        BigDecimal paidRevenue,
        String generatedAt
) {}
