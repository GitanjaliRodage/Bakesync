package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.inventory.StockBalanceResponse;
import com.rodage.bakesync.dto.inventory.StockMovementRequest;
import com.rodage.bakesync.dto.inventory.StockMovementResponse;
import com.rodage.bakesync.entity.OrderItem;
import com.rodage.bakesync.entity.Product;
import com.rodage.bakesync.entity.ProductVariant;
import com.rodage.bakesync.entity.StockBalance;
import com.rodage.bakesync.entity.StockMovement;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.StockMovementType;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.OrderItemRepository;
import com.rodage.bakesync.repository.ProductVariantRepository;
import com.rodage.bakesync.repository.StockBalanceRepository;
import com.rodage.bakesync.repository.StockMovementRepository;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Service
public class InventoryService {

    private static final String ORDER_REFERENCE_TYPE = "ORDER";
    private static final String CANCELLATION_REFERENCE_TYPE = "ORDER_CANCELLATION";

    private final StockBalanceRepository stockBalanceRepository;
    private final StockMovementRepository stockMovementRepository;
    private final ProductVariantRepository productVariantRepository;
    private final OrderItemRepository orderItemRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public InventoryService(StockBalanceRepository stockBalanceRepository,
                            StockMovementRepository stockMovementRepository,
                            ProductVariantRepository productVariantRepository,
                            OrderItemRepository orderItemRepository,
                            UserRepository userRepository,
                            AuditService auditService) {
        this.stockBalanceRepository = stockBalanceRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.productVariantRepository = productVariantRepository;
        this.orderItemRepository = orderItemRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional
    public StockBalanceResponse getOrCreateBalance(Long variantId) {
        ProductVariant variant = findVariant(variantId);
        return toBalanceResponse(getOrCreateBalanceEntity(variantId, variant));
    }

    @Transactional(readOnly = true)
    public List<StockBalanceResponse> listBalances() {
        return stockBalanceRepository.findAll()
                .stream()
                .map(this::toBalanceResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<StockMovementResponse> listMovements(Long variantId) {
        findVariant(variantId);
        return stockMovementRepository.findByVariantIdOrderByCreatedAtDesc(variantId)
                .stream()
                .map(this::toMovementResponse)
                .toList();
    }

    @Transactional
    public StockMovementResponse stockIn(Long variantId, StockMovementRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Stock movement request is required");
        }
        return stockIn(variantId, requirePositiveQuantityDelta(request, "Stock-in quantity must be greater than zero"), request.reason());
    }

    @Transactional
    public StockMovementResponse stockIn(Long variantId, int quantity, String reason) {
        if (quantity <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Stock-in quantity must be greater than zero");
        }
        return applyMovement(variantId, quantity, StockMovementType.STOCK_IN, "STOCK_IN", reason);
    }

    @Transactional
    public StockMovementResponse stockOut(Long variantId, StockMovementRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Stock movement request is required");
        }
        return stockOut(variantId, requirePositiveQuantityDelta(request, "Stock-out quantity must be greater than zero"), request.reason());
    }

    @Transactional
    public StockMovementResponse stockOut(Long variantId, int quantity, String reason) {
        if (quantity <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Stock-out quantity must be greater than zero");
        }
        return applyMovement(variantId, -quantity, StockMovementType.STOCK_OUT, "STOCK_OUT", reason);
    }

    @Transactional
    public StockMovementResponse adjust(Long variantId, StockMovementRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Stock movement request is required");
        }
        return adjust(variantId, requireQuantityDelta(request), request.reason());
    }

    @Transactional
    public StockMovementResponse adjust(Long variantId, int quantityDelta, String reason) {
        if (quantityDelta == 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "quantityDelta must be non-zero");
        }
        return applyMovement(variantId, quantityDelta, StockMovementType.ADJUSTMENT, "ADJUSTMENT", reason);
    }

    @Transactional
    public void deductForOrder(Long orderId, Long variantId, int quantity) {
        if (orderId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order id is required");
        }
        if (quantity <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Deduct quantity must be greater than zero");
        }

        ProductVariant variant = findVariant(variantId);
        StockBalance balance = getOrCreateBalanceEntity(variantId, variant);
        int currentQuantity = normalize(balance.getQuantityOnHand());
        if (currentQuantity < quantity) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Insufficient stock for variant " + variantId);
        }

        int balanceAfter = currentQuantity - quantity;
        balance.setQuantityOnHand(balanceAfter);
        StockBalance savedBalance = stockBalanceRepository.save(balance);
        StockMovement movement = buildMovement(variant, StockMovementType.ORDER_DEDUCTION, -quantity, balanceAfter,
                "Order deduction", ORDER_REFERENCE_TYPE, orderId);
        StockMovement savedMovement = stockMovementRepository.save(movement);
        auditService.record("ORDER_DEDUCTION", "StockBalance", savedBalance.getId(),
                "orderId=" + orderId + ";variantId=" + variantId + ";quantity=" + quantity
                        + ";balanceAfter=" + balanceAfter + ";movementId=" + savedMovement.getId());
    }

    @Transactional
    public void restoreForCancelledOrder(Long orderId) {
        if (orderId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order id is required");
        }

        List<OrderItem> items = orderItemRepository.findByOrderId(orderId);
        if (items == null || items.isEmpty()) {
            return;
        }

        List<StockMovement> deductions = stockMovementRepository
                .findByReferenceTypeAndReferenceIdAndMovementType(ORDER_REFERENCE_TYPE, orderId, StockMovementType.ORDER_DEDUCTION);
        Map<Long, Integer> deductionTotals = new LinkedHashMap<>();
        for (StockMovement movement : deductions) {
            if (movement == null
                    || movement.getVariant() == null
                    || movement.getVariant().getId() == null
                    || movement.getQuantityDelta() == null) {
                continue;
            }
            int amount = Math.abs(movement.getQuantityDelta());
            if (amount > 0) {
                deductionTotals.merge(movement.getVariant().getId(), amount, Integer::sum);
            }
        }

        Set<Long> processedVariants = new LinkedHashSet<>();
        for (OrderItem item : items) {
            ProductVariant variant = item == null ? null : item.getVariant();
            if (variant == null || variant.getId() == null) {
                continue;
            }

            Long variantId = variant.getId();
            if (!processedVariants.add(variantId)) {
                continue;
            }

            Integer restoreQuantity = deductionTotals.get(variantId);
            if (restoreQuantity == null || restoreQuantity <= 0) {
                continue;
            }

            boolean alreadyRestored = stockMovementRepository
                    .existsByReferenceTypeAndReferenceIdAndMovementTypeAndVariantId(
                            CANCELLATION_REFERENCE_TYPE, orderId, StockMovementType.ORDER_RESTORATION, variantId);
            if (alreadyRestored) {
                continue;
            }

            StockBalance balance = getOrCreateBalanceEntity(variantId, variant);
            int balanceAfter = normalize(balance.getQuantityOnHand()) + restoreQuantity;
            balance.setQuantityOnHand(balanceAfter);
            StockBalance savedBalance = stockBalanceRepository.save(balance);
            StockMovement movement = buildMovement(variant, StockMovementType.ORDER_RESTORATION, restoreQuantity,
                    balanceAfter, "Order cancellation restoration", CANCELLATION_REFERENCE_TYPE, orderId);
            StockMovement savedMovement = stockMovementRepository.save(movement);
            auditService.record("ORDER_RESTORATION", "StockBalance", savedBalance.getId(),
                    "orderId=" + orderId + ";variantId=" + variantId + ";quantity=" + restoreQuantity
                            + ";balanceAfter=" + balanceAfter + ";movementId=" + savedMovement.getId());
        }
    }

    private StockMovementResponse applyMovement(Long variantId,
                                                int quantityDelta,
                                                StockMovementType movementType,
                                                String action,
                                                String reason) {
        if (quantityDelta == 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "quantityDelta must be non-zero");
        }

        ProductVariant variant = findVariant(variantId);
        StockBalance balance = getOrCreateBalanceEntity(variantId, variant);
        int balanceAfter = normalize(balance.getQuantityOnHand()) + quantityDelta;
        if (balanceAfter < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Insufficient stock for variant " + variantId);
        }

        balance.setQuantityOnHand(balanceAfter);
        StockBalance savedBalance = stockBalanceRepository.save(balance);
        StockMovement movement = buildMovement(variant, movementType, quantityDelta, balanceAfter, reason, null, null);
        StockMovement savedMovement = stockMovementRepository.save(movement);
        auditService.record(action, "StockBalance", savedBalance.getId(),
                "variantId=" + variantId + ";quantityDelta=" + quantityDelta
                        + ";balanceAfter=" + balanceAfter + ";movementId=" + savedMovement.getId());
        return toMovementResponse(savedMovement);
    }

    private StockBalance getOrCreateBalanceEntity(Long variantId, ProductVariant variant) {
        Optional<StockBalance> existing = stockBalanceRepository.findByVariantId(variantId);
        if (existing.isPresent()) {
            return existing.get();
        }

        StockBalance balance = new StockBalance();
        balance.setVariant(variant);
        balance.setQuantityOnHand(0);
        balance.setReservedQuantity(0);
        StockBalance saved = stockBalanceRepository.save(balance);
        auditService.record("INITIALIZE", "StockBalance", saved.getId(), "variantId=" + variantId);
        return saved;
    }

    private StockMovement buildMovement(ProductVariant variant,
                                        StockMovementType movementType,
                                        int quantityDelta,
                                        int balanceAfter,
                                        String reason,
                                        String referenceType,
                                        Long referenceId) {
        StockMovement movement = new StockMovement();
        movement.setVariant(variant);
        movement.setMovementType(movementType);
        movement.setQuantityDelta(quantityDelta);
        movement.setBalanceAfter(balanceAfter);
        movement.setReason(trimToNull(reason));
        movement.setReferenceType(referenceType);
        movement.setReferenceId(referenceId);
        movement.setCreatedBy(getCurrentUserOrNull());
        return movement;
    }

    private ProductVariant findVariant(Long variantId) {
        if (variantId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Variant id is required");
        }
        return productVariantRepository.findById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("Product variant not found"));
    }

    private int requireQuantityDelta(StockMovementRequest request) {
        if (request.quantityDelta() == null || request.quantityDelta() == 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "quantityDelta must be non-zero");
        }
        return request.quantityDelta();
    }

    private int requirePositiveQuantityDelta(StockMovementRequest request, String message) {
        int quantityDelta = requireQuantityDelta(request);
        if (quantityDelta < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, message);
        }
        return quantityDelta;
    }

    private User getCurrentUserOrNull() {
        try {
            return SecurityUtil.getCurrentUser(userRepository);
        } catch (Exception ignored) {
            return null;
        }
    }

    private int normalize(Integer value) {
        return value == null ? 0 : value;
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private StockBalanceResponse toBalanceResponse(StockBalance balance) {
        ProductVariant variant = balance.getVariant();
        Product product = variant == null ? null : variant.getProduct();
        return new StockBalanceResponse(
                balance.getId(),
                variant == null ? null : variant.getId(),
                product == null ? null : product.getName(),
                variant == null ? null : variant.getName(),
                variant == null ? null : variant.getSku(),
                balance.getQuantityOnHand(),
                balance.getReservedQuantity()
        );
    }

    private StockMovementResponse toMovementResponse(StockMovement movement) {
        ProductVariant variant = movement.getVariant();
        return new StockMovementResponse(
                movement.getId(),
                variant == null ? null : variant.getId(),
                movement.getMovementType() == null ? null : movement.getMovementType().name(),
                movement.getQuantityDelta(),
                movement.getBalanceAfter(),
                movement.getReason(),
                movement.getReferenceType(),
                movement.getReferenceId(),
                movement.getCreatedAt()
        );
    }
}
