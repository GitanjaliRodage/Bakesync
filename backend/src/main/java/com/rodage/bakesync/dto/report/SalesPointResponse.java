package com.rodage.bakesync.dto.report;

import java.math.BigDecimal;

public record SalesPointResponse(
        String label,
        BigDecimal amount,
        long orders
) {}
