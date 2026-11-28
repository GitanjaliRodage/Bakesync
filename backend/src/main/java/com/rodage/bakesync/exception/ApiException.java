package com.rodage.bakesync.exception;

import org.springframework.http.HttpStatus;

public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public ApiException(HttpStatus status, String message, Throwable cause) {
        super(message, cause);
        this.status = status;
    }

    public ApiException(String message, HttpStatus status) {
        this(status, message);
    }

    public HttpStatus getStatus() {
        return status;
    }
}
