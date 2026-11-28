package com.rodage.bakesync.dto.report;

import java.util.List;

public record ReportBundleResponse(
        ReportSummaryResponse summary,
        List<SalesPointResponse> salesByDay,
        List<OrderStatusCountResponse> ordersByStatus,
        List<BookingStatusCountResponse> bookingsByStatus,
        List<LowStockResponse> lowStock
) {}
