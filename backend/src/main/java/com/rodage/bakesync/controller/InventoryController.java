package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.inventory.StockBalanceResponse;
import com.rodage.bakesync.dto.inventory.StockMovementRequest;
import com.rodage.bakesync.dto.inventory.StockMovementResponse;
import com.rodage.bakesync.service.InventoryService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<StockBalanceResponse>> listBalances() {
        return ResponseEntity.ok(inventoryService.listBalances());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/{variantId}")
    public ResponseEntity<StockBalanceResponse> getBalance(@PathVariable Long variantId) {
        return ResponseEntity.ok(inventoryService.getOrCreateBalance(variantId));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/{variantId}/stock-in")
    public ResponseEntity<StockMovementResponse> stockIn(@PathVariable Long variantId,
                                                         @RequestBody StockMovementRequest request) {
        return ResponseEntity.ok(inventoryService.stockIn(variantId, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/{variantId}/stock-out")
    public ResponseEntity<StockMovementResponse> stockOut(@PathVariable Long variantId,
                                                          @RequestBody StockMovementRequest request) {
        return ResponseEntity.ok(inventoryService.stockOut(variantId, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/{variantId}/adjust")
    public ResponseEntity<StockMovementResponse> adjust(@PathVariable Long variantId,
                                                        @RequestBody StockMovementRequest request) {
        return ResponseEntity.ok(inventoryService.adjust(variantId, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/{variantId}/movements")
    public ResponseEntity<List<StockMovementResponse>> listMovements(@PathVariable Long variantId) {
        return ResponseEntity.ok(inventoryService.listMovements(variantId));
    }
}
