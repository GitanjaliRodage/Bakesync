package com.rodage.bakesync.dto.invoice;

import com.rodage.bakesync.entity.Invoice;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record InvoiceResponse(Long id,
                              Long orderId,
                              String invoiceNumber,
                              LocalDateTime issuedAt,
                              BigDecimal subtotal,
                              BigDecimal taxAmount,
                              BigDecimal totalAmount,
                              String businessName,
                              String businessAddress,
                              String contactPhone,
                              String contactEmail,
                              String taxLabel,
                              String taxNumber,
                              String currencyCode,
                              String notes) {

    public static InvoiceResponse from(Invoice invoice) {
        return new InvoiceResponse(
            invoice.getId(),
            invoice.getOrder().getId(),
            invoice.getInvoiceNumber(),
            invoice.getIssuedAt(),
            invoice.getSubtotal(),
            invoice.getTaxAmount(),
            invoice.getTotalAmount(),
            invoice.getBusinessName(),
            invoice.getBusinessAddress(),
            invoice.getContactPhone(),
            invoice.getContactEmail(),
            invoice.getTaxLabel(),
            invoice.getTaxNumber(),
            invoice.getCurrencyCode(),
            invoice.getNotes()
        );
    }
}
