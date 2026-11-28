package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.category.CategoryRequest;
import com.rodage.bakesync.dto.category.CategoryResponse;
import com.rodage.bakesync.dto.common.PagedResponse;
import com.rodage.bakesync.entity.Category;
import com.rodage.bakesync.entity.MediaAsset;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.CategoryRepository;
import com.rodage.bakesync.repository.MediaAssetRepository;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final MediaAssetRepository mediaAssetRepository;
    private final AuditService auditService;

    @PersistenceContext
    private EntityManager entityManager;

    public CategoryService(CategoryRepository categoryRepository,
                           MediaAssetRepository mediaAssetRepository,
                           AuditService auditService) {
        this.categoryRepository = categoryRepository;
        this.mediaAssetRepository = mediaAssetRepository;
        this.auditService = auditService;
    }

    public PagedResponse<CategoryResponse> list(String search,
                                                Boolean activeOnly,
                                                String sortBy,
                                                String direction,
                                                int page,
                                                int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.max(size, 1);
        int firstResult = (int) Math.min((long) safePage * safeSize, Integer.MAX_VALUE);

        CriteriaBuilder cb = entityManager.getCriteriaBuilder();

        CriteriaQuery<Category> query = cb.createQuery(Category.class);
        Root<Category> root = query.from(Category.class);
        query.where(cb.and(categoryPredicates(cb, root, search, activeOnly).toArray(Predicate[]::new)));
        query.orderBy(categoryOrders(cb, root, sortBy, direction));

        TypedQuery<Category> typedQuery = entityManager.createQuery(query);
        typedQuery.setFirstResult(firstResult);
        typedQuery.setMaxResults(safeSize);
        List<CategoryResponse> content = typedQuery.getResultList().stream()
                .map(this::toResponse)
                .toList();

        CriteriaQuery<Long> countQuery = cb.createQuery(Long.class);
        Root<Category> countRoot = countQuery.from(Category.class);
        countQuery.select(cb.count(countRoot));
        countQuery.where(cb.and(categoryPredicates(cb, countRoot, search, activeOnly).toArray(Predicate[]::new)));
        long total = entityManager.createQuery(countQuery).getSingleResult();

        return new PagedResponse<>(new PageImpl<>(content, PageRequest.of(safePage, safeSize), total));
    }

    public CategoryResponse get(Long id) {
        return toResponse(getEntity(id));
    }

    public CategoryResponse getBySlug(String slug) {
        if (slug == null || slug.isBlank()) {
            throw new ResourceNotFoundException("Category not found");
        }
        Category category = categoryRepository.findBySlug(slug.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        return toResponse(category);
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        Category category = new Category();
        applyRequest(category, request);
        category = categoryRepository.save(category);
        auditService.record("CREATE", "Category", category.getId(),
                "name=" + category.getName() + ", slug=" + category.getSlug());
        return toResponse(category);
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest request) {
        Category category = getEntity(id);
        applyRequest(category, request);
        category = categoryRepository.save(category);
        auditService.record("UPDATE", "Category", category.getId(),
                "name=" + category.getName() + ", slug=" + category.getSlug());
        return toResponse(category);
    }

    @Transactional
    public CategoryResponse activate(Long id) {
        Category category = getEntity(id);
        category.setActive(true);
        category = categoryRepository.save(category);
        auditService.record("ACTIVATE", "Category", category.getId(), "slug=" + category.getSlug());
        return toResponse(category);
    }

    @Transactional
    public CategoryResponse deactivate(Long id) {
        Category category = getEntity(id);
        category.setActive(false);
        category = categoryRepository.save(category);
        auditService.record("DEACTIVATE", "Category", category.getId(), "slug=" + category.getSlug());
        return toResponse(category);
    }

    @Transactional
    public CategoryResponse delete(Long id) {
        Category category = getEntity(id);
        category.setActive(false);
        category = categoryRepository.save(category);
        auditService.record("DELETE", "Category", category.getId(), "slug=" + category.getSlug());
        return toResponse(category);
    }

    private Category getEntity(Long id) {
        if (id == null) {
            throw new ResourceNotFoundException("Category not found");
        }
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
    }

    private void applyRequest(Category category, CategoryRequest request) {
        category.setName(request.name().trim());
        String existingSlug = category.getSlug();
        if ((request.slug() == null || request.slug().isBlank())
                && existingSlug != null && !existingSlug.isBlank()) {
            category.setSlug(existingSlug);
        } else {
            category.setSlug(resolveSlug(request.slug(), request.name(), category.getId(),
                    categoryRepository::existsBySlugAndIdNot));
        }
        category.setDescription(trimToNull(request.description()));
        category.setImageMedia(request.imageMediaId() == null ? null : getMedia(request.imageMediaId()));
        category.setDisplayOrder(request.displayOrder() == null ? 0 : request.displayOrder());
        category.setActive(request.active() == null || request.active());
    }

    private MediaAsset getMedia(Long id) {
        return mediaAssetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Media not found"));
    }

    private List<Predicate> categoryPredicates(CriteriaBuilder cb,
                                               Root<Category> root,
                                               String search,
                                               Boolean activeOnly) {
        List<Predicate> predicates = new ArrayList<>();
        if (Boolean.TRUE.equals(activeOnly)) {
            predicates.add(cb.isTrue(root.<Boolean>get("active")));
        }
        if (search != null && !search.isBlank()) {
            String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
            predicates.add(cb.or(
                    cb.like(cb.lower(root.<String>get("name")), pattern),
                    cb.like(cb.lower(root.<String>get("description")), pattern)
            ));
        }
        return predicates;
    }

    private Order[] categoryOrders(CriteriaBuilder cb, Root<Category> root, String sortBy, String direction) {
        boolean descending = "desc".equalsIgnoreCase(direction);
        String sort = normalizeSort(sortBy);
        Path<?> primary = switch (sort) {
            case "name" -> root.<String>get("name");
            case "id" -> root.<Long>get("id");
            default -> root.<Integer>get("displayOrder");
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
            default -> "displayOrder";
        };
    }

    private String resolveSlug(String requested, String name, Long currentId, SlugExists exists) {
        String base = slugify(requested == null || requested.isBlank() ? name : requested);
        if (base.isBlank()) {
            base = "category";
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

    private CategoryResponse toResponse(Category category) {
        MediaAsset media = category.getImageMedia();
        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getSlug(),
                category.getDescription(),
                media == null ? null : media.getId(),
                media == null ? null : media.getPublicUrl(),
                category.getDisplayOrder(),
                category.getActive());
    }

    private interface SlugExists {
        boolean exists(String slug, Long id);
    }
}
