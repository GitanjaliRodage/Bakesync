package com.rodage.bakesync.repository;

import com.rodage.bakesync.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

    Optional<Product> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);

    List<Product> findByCategoryId(Long categoryId);

    List<Product> findAllByActiveTrue();

    List<Product> findAllByActiveTrueOrderByNameAsc();

    List<Product> findAllByFeaturedTrue();

    List<Product> findAllByBestSellerTrue();
}
