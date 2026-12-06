package com.ginova.catalog;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    Optional<Product> findBySlugAndActiveTrue(String slug);

    List<Product> findByActiveTrueOrderByHotDescIdDesc();

    List<Product> findByActiveTrueAndHotTrueOrderByIdDesc(Pageable pageable);

    List<Product> findByActiveTrueAndCategorySlugOrderByHotDescIdDesc(String categorySlug, Pageable pageable);

    List<Product> findByActiveTrueAndCategorySlugOrderByHotDescIdDesc(String categorySlug);

    List<Product> findByActiveTrueAndNameContainingIgnoreCaseOrActiveTrueAndBrandContainingIgnoreCase(String name, String brand);

    Page<Product> findByActiveTrueAndNameContainingIgnoreCaseOrActiveTrueAndBrandContainingIgnoreCase(String name, String brand, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);
}
