package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.invoice.InvoiceResponse;
import com.rodage.bakesync.entity.BusinessSetting;
import com.rodage.bakesync.entity.Invoice;
import com.rodage.bakesync.entity.Order;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.BusinessSettingRepository;
import com.rodage.bakesync.repository.InvoiceRepository;
import com.rodage.bakesync.repository.OrderRepository;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final OrderRepository orderRepository;
    private final BusinessSettingRepository businessSettingRepository;
    private final AuditService auditService;

    public InvoiceService(InvoiceRepository invoiceRepository,
                          OrderRepository orderRepository,
                          BusinessSettingRepository businessSettingRepository,
                          AuditService auditService) {
        this.invoiceRepository = invoiceRepository;
        this.orderRepository = orderRepository;
        this.businessSettingRepository = businessSettingRepository;
        this.auditService = auditService;
    }

    @Transactional
    public InvoiceResponse createForOrder(Order order) {
        return invoiceRepository.findByOrderId(order.getId())
            .map(InvoiceResponse::from)
            .orElseGet(() -> createInvoice(order));
    }

    @Transactional
    public InvoiceResponse getOrCreateForOrder(Long orderId) {
        return createForOrder(findOrder(orderId));
    }

    @Transactional
    public InvoiceResponse getForCustomer(Long orderId) {
        Order order = findOrder(orderId);
        requireOwner(order);
        return createForOrder(order);
    }

    @Transactional(readOnly = true)
    public List<InvoiceResponse> listAll() {
        return invoiceRepository.findAllByOrderByCreatedAtDesc().stream()
            .map(InvoiceResponse::from)
            .toList();
    }

    private InvoiceResponse createInvoice(Order order) {
        BusinessSetting setting = businessSettingRepository.findById(1L).orElse(null);

        Invoice invoice = new Invoice();
        invoice.setOrder(order);
        invoice.setInvoiceNumber("INV-" + order.getOrderNumber());
        invoice.setIssuedAt(LocalDateTime.now());
        invoice.setSubtotal(order.getSubtotal());
        invoice.setTaxAmount(order.getTaxAmount());
        invoice.setTotalAmount(order.getTotalAmount());
        invoice.setBusinessName(requiredValue(setting == null ? null : setting.getBusinessName()));
        invoice.setBusinessAddress(optionalValue(setting == null ? null : setting.getAddress()));
        invoice.setContactPhone(optionalValue(setting == null ? null : setting.getContactPhone()));
        invoice.setContactEmail(optionalValue(setting == null ? null : setting.getContactEmail()));
        invoice.setTaxLabel(optionalValue(setting == null ? null : setting.getTaxLabel()));
        invoice.setTaxNumber(optionalValue(setting == null ? null : setting.getTaxNumber()));
        invoice.setCurrencyCode(requiredValue(setting == null ? null : setting.getCurrencyCode()));
        invoice.setNotes(optionalValue(setting == null ? null : setting.getInvoiceFooter()));

        Invoice saved = invoiceRepository.save(invoice);
        auditService.record("INVOICE_CREATED", "INVOICE", saved.getId(),
            "Invoice " + saved.getInvoiceNumber() + " created for order " + order.getOrderNumber());
        return InvoiceResponse.from(saved);
    }

    private Order findOrder(Long orderId) {
        return orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
    }

    private void requireOwner(Order order) {
        if (SecurityUtil.isAdmin()) {
            return;
        }
        if (!order.getCustomer().getId().equals(SecurityUtil.getCurrentUserId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have access to this order");
        }
    }

    private String requiredValue(String value) {
        if (value == null || value.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Business name and currency code are required for invoice generation");
        }
        return value.trim();
    }

    private String optionalValue(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
