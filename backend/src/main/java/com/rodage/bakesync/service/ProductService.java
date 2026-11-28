package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.common.PagedResponse;
import com.rodage.bakesync.dto.product.ProductImageRequest;
import com.rodage.bakesync.dto.product.ProductImageResponse;
import com.rodage.bakesync.dto.product.ProductRequest;
import com.rodage.bakesync.dto.product.ProductResponse;
import com.rodage.bakesync.dto.product.ProductVariantRequest;
import com.rodage.bakesync.dto.product.ProductVariantResponse;
import com.rodage.bakesync.entity.Category;
import com.rodage.bakesync.entity.MediaAsset;
import com.rodage.bakesync.entity.Product;
import com.rodage.bakesync.entity.ProductImage;
import com.rodage.bakesync.entity.ProductVariant;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.exception.UnauthorizedException;
import com.rodage.bakesync.repository.CategoryRepository;
import com.rodage.bakesync.repository.MediaAssetRepository;
import com.rodage.bakesync.repository.ProductImageRepository;
import com.rodage.bakesync.repository.ProductRepository;
import com.rodage.bakesync.repository.ProductVariantRepository;
import com.rodage.bakesync.util.SecurityUtil;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Order;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final MediaAssetRepository mediaAssetRepository;
    private final ProductVariantRepository variantRepository;
    private final ProductImageRepository imageRepository;
    private final AuditService auditService;

    @PersistenceContext
    private EntityManager entityManager;

    public ProductService(ProductRepository productRepository,
                          CategoryRepository categoryRepository,
                          MediaAssetRepository mediaAssetRepository,
                          ProductVariantRepository variantRepository,
                          ProductImageRepository imageRepository,
                          AuditService auditService) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.mediaAssetRepository = mediaAssetRepository;
        this.variantRepository = variantRepository;
        this.imageRepository = imageRepository;
        this.auditService = auditService;
    }

    public PagedResponse<ProductResponse> list(Long categoryId,
                                               String search,
                                               Boolean activeOnly,
                                               Boolean featured,
                                               Boolean bestSeller,
                                               String sortBy,
                                               String direction,
                                               int page,
                                               int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.max(size, 1);
        int firstResult = (int) Math.min((long) safePage * safeSize, Integer.MAX_VALUE);

        CriteriaBuilder cb = entityManager.getCriteriaBuilder();

        CriteriaQuery<Product> query = cb.createQuery(Product.class);
        Root<Product> root = query.from(Product.class);
        query.where(cb.and(productPredicates(cb, root, categoryId, search, activeOnly, featured, bestSeller)
                .toArray(Predicate[]::new)));
        query.orderBy(productOrders(cb, root, sortBy, direction));

        TypedQuery<Product> typedQuery = entityManager.createQuery(query);
        typedQuery.setFirstResult(firstResult);
        typedQuery.setMaxResults(safeSize);
        List<ProductResponse> content = typedQuery.getResultList().stream()
                .map(this::toResponse)
                .toList();

        CriteriaQuery<Long> countQuery = cb.createQuery(Long.class);
        Root<Product> countRoot = countQuery.from(Product.class);
        countQuery.select(cb.count(countRoot));
        countQuery.where(cb.and(productPredicates(cb, countRoot, categoryId, search, activeOnly, featured, bestSeller)
                .toArray(Predicate[]::new)));
        long total = entityManager.createQuery(countQuery).getSingleResult();

        return new PagedResponse<>(new PageImpl<>(content, PageRequest.of(safePage, safeSize), total));
    }

    public PagedResponse<ProductResponse> featured(String search,
                                                   String sortBy,
                                                   String direction,
                                                   int page,
                                                   int size) {
        return list(null, search, true, true, null, sortBy, direction, page, size);
    }

    public PagedResponse<ProductResponse> bestSellers(String search,
                                                      String sortBy,
                                                      String direction,
                                                      int page,
                                                      int size) {
        return list(null, search, true, null, true, sortBy, direction, page, size);
    }

    public ProductResponse get(Long id) {
        return toResponse(getReadableEntity(id));
    }

    public ProductResponse getBySlug(String slug) {
        if (slug == null || slug.isBlank()) {
            throw new ResourceNotFoundException("Product not found");
        }
        return toResponse(getReadableEntityBySlug(slug));
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        Product product = new Product();
        applyRequest(product, request);
        product = productRepository.save(product);
        auditService.record("CREATE", "Product", product.getId(),
                "name=" + product.getName() + ", slug=" + product.getSlug());
        return toResponse(product);
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = getEntity(id);
        applyRequest(product, request);
        product = productRepository.save(product);
        auditService.record("UPDATE", "Product", product.getId(),
                "name=" + product.getName() + ", slug=" + product.getSlug());
        return toResponse(product);
    }

    @Transactional
    public ProductResponse activate(Long id) {
        Product product = getEntity(id);
        product.setActive(true);
        product = productRepository.save(product);
        auditService.record("ACTIVATE", "Product", product.getId(), "slug=" + product.getSlug());
        return toResponse(product);
    }

    @Transactional
    public ProductResponse deactivate(Long id) {
        Product product = getEntity(id);
        product.setActive(false);
        product = productRepository.save(product);
        auditService.record("DEACTIVATE", "Product", product.getId(), "slug=" + product.getSlug());
        return toResponse(product);
    }

    @Transactional
    public ProductResponse delete(Long id) {
        Product product = getEntity(id);
        product.setActive(false);
        product = productRepository.save(product);
        auditService.record("DELETE", "Product", product.getId(), "slug=" + product.getSlug());
        return toResponse(product);
    }

    @Transactional
    public ProductVariantResponse addVariant(Long productId, ProductVariantRequest request) {
        Product product = getProductEntity(productId);
        validateVariant(request);
        String sku = request.sku().trim();
        if (variantRepository.existsBySku(sku)) {
            throw new ApiException(HttpStatus.CONFLICT, "SKU already exists");
        }
        ProductVariant variant = new ProductVariant();
        applyVariant(variant, product, request, sku);
        variant = variantRepository.save(variant);
        auditService.record("CREATE", "ProductVariant", variant.getId(),
                "productId=" + productId + ", sku=" + sku);
        return toVariantResponse(variant);
    }

    @Transactional
    public ProductVariantResponse updateVariant(Long variantId, ProductVariantRequest request) {
        ProductVariant variant = getVariantEntity(variantId);
        validateVariant(request);
        String sku = request.sku().trim();
        if (variantRepository.existsBySkuAndIdNot(sku, variantId)) {
            throw new ApiException(HttpStatus.CONFLICT, "SKU already exists");
        }
        applyVariant(variant, variant.getProduct(), request, sku);
        variant = variantRepository.save(variant);
        auditService.record("UPDATE", "ProductVariant", variant.getId(), "sku=" + sku);
        return toVariantResponse(variant);
    }

    @Transactional
    public ProductVariantResponse activateVariant(Long variantId) {
        ProductVariant variant = getVariantEntity(variantId);
        variant.setActive(true);
        variant = variantRepository.save(variant);
        auditService.record("ACTIVATE", "ProductVariant", variant.getId(), "sku=" + variant.getSku());
        return toVariantResponse(variant);
    }

    @Transactional
    public ProductVariantResponse deactivateVariant(Long variantId) {
        ProductVariant variant = getVariantEntity(variantId);
        variant.setActive(false);
        variant = variantRepository.save(variant);
        auditService.record("DEACTIVATE", "ProductVariant", variant.getId(), "sku=" + variant.getSku());
        return toVariantResponse(variant);
    }

    @Transactional
    public ProductVariantResponse deleteVariant(Long variantId) {
        ProductVariant variant = getVariantEntity(variantId);
        variant.setActive(false);
        variant = variantRepository.save(variant);
        auditService.record("DELETE", "ProductVariant", variant.getId(), "sku=" + variant.getSku());
        return toVariantResponse(variant);
    }

    @Transactional
    public ProductImageResponse addImage(Long productId, ProductImageRequest request) {
        Product product = getProductEntity(productId);
        MediaAsset media = getMedia(request.mediaId());
        if (request.primaryImage()) {
            clearPrimary(productId, null);
        }
        ProductImage image = new ProductImage();
        image.setProduct(product);
        image.setMedia(media);
        image.setDisplayOrder(request.displayOrder() == null ? 0 : request.displayOrder());
        image.setPrimaryImage(request.primaryImage());
        image = imageRepository.save(image);
        auditService.record("CREATE", "ProductImage", image.getId(),
                "productId=" + productId + ", mediaId=" + media.getId());
        return toImageResponse(image);
    }

    @Transactional
    public ProductImageResponse updateImage(Long imageId, ProductImageRequest request) {
        ProductImage image = getImageEntity(imageId);
        MediaAsset media = getMedia(request.mediaId());
        image.setMedia(media);
        image.setDisplayOrder(request.displayOrder() == null ? 0 : request.displayOrder());
        if (request.primaryImage()) {
            clearPrimary(image.getProduct().getId(), imageId);
            image.setPrimaryImage(true);
        } else {
            image.setPrimaryImage(false);
        }
        image = imageRepository.save(image);
        auditService.record("UPDATE", "ProductImage", image.getId(), "mediaId=" + media.getId());
        return toImageResponse(image);
    }

    @Transactional
    public ProductImageResponse setPrimaryImage(Long imageId) {
        ProductImage image = getImageEntity(imageId);
        clearPrimary(image.getProduct().getId(), imageId);
        image.setPrimaryImage(true);
        image = imageRepository.save(image);
        auditService.record("SET_PRIMARY", "ProductImage", image.getId(),
                "productId=" + image.getProduct().getId());
        return toImageResponse(image);
    }

    @Transactional
    public void removeImage(Long imageId) {
        ProductImage image = getImageEntity(imageId);
        imageRepository.delete(image);
        auditService.record("DELETE", "ProductImage", imageId,
                "productId=" + image.getProduct().getId());
    }

    private Product getReadableEntity(Long id) {
        Product product = getEntity(id);
        if (!product.isActive() && !isAdminRequest()) {
            throw new ResourceNotFoundException("Product not found");
        }
        return product;
    }

    private Product getReadableEntityBySlug(String slug) {
        Product product = productRepository.findBySlug(slug.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
        if (!product.isActive() && !isAdminRequest()) {
            throw new ResourceNotFoundException("Product not found");
        }
        return product;
    }

    private boolean isAdminRequest() {
        try {
            if (SecurityUtil.isAdmin()) {
                return true;
            }
        } catch (UnauthorizedException ignored) {
        }
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null
                && authentication.isAuthenticated()
                && authentication.getAuthorities().stream()
                        .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
    }

    private Product getEntity(Long id) {
        if (id == null) {
            throw new ResourceNotFoundException("Product not found");
        }
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
    }

    private Product getProductEntity(Long id) {
        return getEntity(id);
    }

    private Category getCategoryEntity(Long id) {
        if (id == null) {
            throw new ResourceNotFoundException("Category not found");
        }
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
    }

    private ProductVariant getVariantEntity(Long id) {
        if (id == null) {
            throw new ResourceNotFoundException("Variant not found");
        }
        return variantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Variant not found"));
    }

    private ProductImage getImageEntity(Long id) {
        if (id == null) {
            throw new ResourceNotFoundException("Product image not found");
        }
        return imageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product image not found"));
    }

    private MediaAsset getMedia(Long id) {
        if (id == null) {
            throw new ResourceNotFoundException("Media not found");
        }
        return mediaAssetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Media not found"));
    }

    private void applyRequest(Product product, ProductRequest request) {
        product.setCategory(getCategoryEntity(request.categoryId()));
        product.setName(request.name().trim());
        String existingSlug = product.getSlug();
        if ((request.slug() == null || request.slug().isBlank())
                && existingSlug != null && !existingSlug.isBlank()) {
            product.setSlug(existingSlug);
        } else {
            product.setSlug(resolveSlug(request.slug(), request.name(), product.getId(),
                    productRepository::existsBySlugAndIdNot));
        }
        product.setDescription(trimToNull(request.description()));
        product.setActive(request.active() == null || request.active());
        product.setFeatured(Boolean.TRUE.equals(request.featured()));
        product.setBestSeller(Boolean.TRUE.equals(request.bestSeller()));
        product.setPreparationNotes(trimToNull(request.preparationNotes()));
    }

    private void applyVariant(ProductVariant variant,
                              Product product,
                              ProductVariantRequest request,
                              String sku) {
        variant.setProduct(product);
        variant.setName(request.name().trim());
        variant.setWeightGrams(request.weightGrams());
        variant.setCustomWeight(request.customWeight());
        variant.setSku(sku);
        variant.setPrice(request.price());
        variant.setCompareAtPrice(request.compareAtPrice());
        variant.setActive(request.active() == null || request.active());
    }

    private void validateVariant(ProductVariantRequest request) {
        if (request.name() == null || request.name().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Variant name is required");
        }
        if (request.sku() == null || request.sku().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "SKU is required");
        }
        if (request.price() == null || request.price().compareTo(BigDecimal.ZERO) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Price must be zero or greater");
        }
        if (request.compareAtPrice() != null && request.compareAtPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Compare-at price must be zero or greater");
        }
        if (request.customWeight() && request.weightGrams() != null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Custom-weight variants cannot have a fixed weight");
        }
        if (!request.customWeight() && (request.weightGrams() == null || request.weightGrams() <= 0)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Weight must be greater than zero");
        }
    }

    private void clearPrimary(Long productId, Long exceptId) {
        for (ProductImage current : imageRepository.findAllByProductIdAndPrimaryImageTrue(productId)) {
            if (!current.getId().equals(exceptId)) {
                current.setPrimaryImage(false);
                imageRepository.save(current);
            }
        }
    }

    private List<Predicate> productPredicates(CriteriaBuilder cb,
                                              Root<Product> root,
                                              Long categoryId,
                                              String search,
                                              Boolean activeOnly,
                                              Boolean featured,
                                              Boolean bestSeller) {
        List<Predicate> predicates = new ArrayList<>();
        Path<Category> category = root.<Category>get("category");
        if (categoryId != null) {
            predicates.add(cb.equal(category.<Long>get("id"), categoryId));
        }
        if (Boolean.TRUE.equals(activeOnly)) {
            predicates.add(cb.isTrue(root.<Boolean>get("active")));
        }
        if (featured != null) {
            predicates.add(cb.equal(root.<Boolean>get("featured"), featured));
        }
        if (bestSeller != null) {
            predicates.add(cb.equal(root.<Boolean>get("bestSeller"), bestSeller));
        }
        if (search != null && !search.isBlank()) {
            String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
            predicates.add(cb.or(
                    cb.like(cb.lower(root.<String>get("name")), pattern),
                    cb.like(cb.lower(root.<String>get("description")), pattern),
                    cb.like(cb.lower(root.<String>get("preparationNotes")), pattern),
                    cb.like(cb.lower(category.<String>get("name")), pattern)
            ));
        }
        return predicates;
    }

    private Order[] productOrders(CriteriaBuilder cb, Root<Product> root, String sortBy, String direction) {
        boolean descending = "desc".equalsIgnoreCase(direction);
        String sort = normalizeSort(sortBy);
        Path<Category> category = root.<Category>get("category");
        Path<?> primary = switch (sort) {
            case "name" -> root.<String>get("name");
            case "id" -> root.<Long>get("id");
            default -> category.<Integer>get("displayOrder");
        };
        List<Order> orders = new ArrayList<>();
        orders.add(descending ? cb.desc(primary) : cb.asc(primary));
        if (!"id".equals(sort)) {
            orders.add(cb.asc(root.<String>get("name")));
            orders.add(cb.asc(root.<Long>get("id")));
        }
        return orders.toArray(Order[]::new);
    }

    private String normalizeSort(String sortBy) {
        if (sortBy == null || sortBy.isBlank()) {
            return "displayOrder";
        }
        return switch (sortBy.trim().toLowerCase(Locale.ROOT)) {
            case "name" -> "name";
            case "id" -> "id";
            case "categorydisplayorder", "category_display_order", "category-display-order" -> "displayOrder";
            default -> "displayOrder";
        };
    }

    private String resolveSlug(String requested, String name, Long currentId, SlugExists exists) {
        String base = slugify(requested == null || requested.isBlank() ? name : requested);
        if (base.isBlank()) {
            base = "product";
        }
        String candidate = base;
        int suffix = 2;
        while (exists.exists(candidate, currentId == null ? -1L : currentId)) {
            candidate = base + "-" + suffix;
            suffix++;
        }
        return candidate;
    }

    private String slugify(String value) {
        if (value == null) {
            return "";
        }
        return value.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private ProductResponse toResponse(Product product) {
        Category category = product.getCategory();
        List<ProductVariantResponse> variants = variantRepository.findByProductId(product.getId()).stream()
                .sorted(Comparator
                        .comparing((ProductVariant variant) -> variant.getName() == null
                                ? "" : variant.getName().toLowerCase(Locale.ROOT))
                        .thenComparing(variant -> variant.getId() == null ? Long.MAX_VALUE : variant.getId()))
                .map(this::toVariantResponse)
                .toList();
        List<ProductImageResponse> images = imageRepository.findByProductIdOrderByDisplayOrderAsc(product.getId())
                .stream()
                .map(this::toImageResponse)
                .toList();
        return new ProductResponse(
                product.getId(),
                category == null ? null : category.getId(),
                category == null ? null : category.getName(),
                product.getName(),
                product.getSlug(),
                product.getDescription(),
                product.isActive(),
                product.isFeatured(),
                product.isBestSeller(),
                product.getPreparationNotes(),
                variants,
                images);
    }

    private ProductVariantResponse toVariantResponse(ProductVariant variant) {
        return new ProductVariantResponse(
                variant.getId(),
                variant.getProduct() == null ? null : variant.getProduct().getId(),
                variant.getName(),
                variant.getWeightGrams(),
                variant.isCustomWeight(),
                variant.getSku(),
                variant.getPrice(),
                variant.getCompareAtPrice(),
                variant.isActive());
    }

    private ProductImageResponse toImageResponse(ProductImage image) {
        MediaAsset media = image.getMedia();
        return new ProductImageResponse(
                image.getId(),
                media == null ? null : media.getId(),
                media == null ? null : media.getPublicUrl(),
                image.getDisplayOrder(),
                image.isPrimaryImage());
    }

    private interface SlugExists {
        boolean exists(String slug, Long id);
    }
}
