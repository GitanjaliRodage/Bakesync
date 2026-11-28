package com.rodage.bakesync.repository;

import com.rodage.bakesync.entity.StockMovement;
import com.rodage.bakesync.enums.StockMovementType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {

    List<StockMovement> findByVariantId(Long variantId);

    List<StockMovement> findByVariantIdOrderByCreatedAtDesc(Long variantId);

    List<StockMovement> findByMovementType(StockMovementType movementType);

    List<StockMovement> findByReferenceTypeAndReferenceId(String referenceType, Long referenceId);

    List<StockMovement> findByReferenceTypeAndReferenceIdAndMovementType(String referenceType, Long referenceId, StockMovementType movementType);

    boolean existsByReferenceTypeAndReferenceIdAndMovementTypeAndVariantId(String referenceType, Long referenceId, StockMovementType movementType, Long variantId);

    List<StockMovement> findByCreatedById(Long createdById);
}
