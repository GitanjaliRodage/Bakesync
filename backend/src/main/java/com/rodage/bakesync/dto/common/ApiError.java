package com.rodage.bakesync.dto.common;

import java.time.Instant;
import java.util.Map;

public record ApiError(int status,
                       String message,
                       Map<String, String> errors,
                       String path,
                       Instant timestamp) {
}
