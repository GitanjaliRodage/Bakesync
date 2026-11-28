package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.invoice.InvoiceResponse;
import com.rodage.bakesync.service.InvoiceService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class InvoiceController {

    private final InvoiceService invoiceService;

    public InvoiceController(InvoiceService invoiceService) {
        this.invoiceService = invoiceService;
    }

    @GetMapping("/api/orders/{id}/invoice")
    public InvoiceResponse getInvoice(@PathVariable Long id) {
        return invoiceService.getForCustomer(id);
    }

    @GetMapping("/api/admin/invoices")
    @PreAuthorize("hasRole('ADMIN')")
    public List<InvoiceResponse> listInvoices() {
        return invoiceService.listAll();
    }
}
