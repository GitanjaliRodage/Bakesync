package com.rodage.bakesync.repository;

import com.rodage.bakesync.entity.StockBalance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StockBalanceRepository extends JpaRepository<StockBalance, Long> {

    Optional<StockBalance> findByVariantId(Long variantId);

    boolean existsByVariantId(Long variantId);

    List<StockBalance> findByQuantityOnHandLessThanEqualOrderByQuantityOnHandAsc(Integer quantityOnHand);

    long countByQuantityOnHandLessThanEqual(Integer quantityOnHand);
}
