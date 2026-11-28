package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.content.BlogRequest;
import com.rodage.bakesync.dto.content.BlogResponse;
import com.rodage.bakesync.entity.BlogPost;
import com.rodage.bakesync.entity.MediaAsset;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.BlogPostRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Service
public class BlogService {

    private final BlogPostRepository blogPostRepository;
    private final MediaService mediaService;
    private final AuditService auditService;

    public BlogService(BlogPostRepository blogPostRepository,
                       MediaService mediaService,
                       AuditService auditService) {
        this.blogPostRepository = blogPostRepository;
        this.mediaService = mediaService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<BlogResponse> listPublic() {
        return blogPostRepository.findAllByPublishedTrueOrderByPublishedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public BlogResponse getPublic(Long id) {
        BlogPost post = findEntity(id);
        if (!post.isPublished()) {
            throw new ResourceNotFoundException("Blog post not found");
        }
        return toResponse(post);
    }

    @Transactional(readOnly = true)
    public BlogResponse getPublicBySlug(String slug) {
        if (slug == null || slug.isBlank()) {
            throw new ResourceNotFoundException("Blog post not found");
        }
        BlogPost post = blogPostRepository.findBySlug(slug.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Blog post not found"));
        if (!post.isPublished()) {
            throw new ResourceNotFoundException("Blog post not found");
        }
        return toResponse(post);
    }

    @Transactional(readOnly = true)
    public List<BlogResponse> listAdmin() {
        return sortedNewestFirst(blogPostRepository.findAll()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public BlogResponse create(BlogRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Blog post details are required");
        }
        BlogPost post = new BlogPost();
        applyRequest(post, request, true);
        BlogPost saved = blogPostRepository.save(post);
        auditService.record("CREATE", "BlogPost", saved.getId(),
                "slug=" + saved.getSlug() + ";published=" + saved.isPublished());
        return toResponse(saved);
    }

    @Transactional
    public BlogResponse update(Long id, BlogRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Blog post details are required");
        }
        BlogPost post = findEntity(id);
        applyRequest(post, request, false);
        BlogPost saved = blogPostRepository.save(post);
        auditService.record("UPDATE", "BlogPost", saved.getId(),
                "slug=" + saved.getSlug() + ";published=" + saved.isPublished());
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        BlogPost post = findEntity(id);
        blogPostRepository.delete(post);
        auditService.record("DELETE", "BlogPost", id, "slug=" + post.getSlug());
    }

    private BlogPost findEntity(Long id) {
        if (id == null) {
            throw new ResourceNotFoundException("Blog post not found");
        }
        return blogPostRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blog post not found"));
    }

    private void applyRequest(BlogPost post, BlogRequest request, boolean creating) {
        String title = requireText(request.title(), "Title is required");
        String content = requireText(request.content(), "Content is required");
        post.setTitle(title);
        post.setContent(content);
        post.setExcerpt(trimToNull(request.excerpt()));

        boolean keepSlug = !creating
                && (request.slug() == null || request.slug().isBlank())
                && post.getSlug() != null && !post.getSlug().isBlank();
        if (!keepSlug) {
            post.setSlug(resolveSlug(request.slug(), title, creating ? null : post.getId()));
        }

        post.setCoverMedia(request.coverMediaId() == null ? null : mediaService.getEntity(request.coverMediaId()));

        boolean wasPublished = post.isPublished();
        post.setPublished(request.published());
        if (request.published() && (!wasPublished || post.getPublishedAt() == null)) {
            post.setPublishedAt(LocalDateTime.now());
        }
    }

    private String resolveSlug(String requested, String title, Long currentId) {
        String base = slugify(requested == null || requested.isBlank() ? title : requested);
        if (base.isBlank()) {
            base = "post";
        }
        String candidate = base;
        int suffix = 2;
        while (slugExists(candidate, currentId)) {
            candidate = base + "-" + suffix;
            suffix++;
        }
        return candidate;
    }

    private boolean slugExists(String slug, Long currentId) {
        boolean exists = blogPostRepository.existsBySlug(slug);
        if (currentId == null) {
            return exists;
        }
        return blogPostRepository.findBySlug(slug)
                .map(existing -> !Objects.equals(currentId, existing.getId()))
                .orElse(exists);
    }

    private String slugify(String value) {
        if (value == null) {
            return "";
        }
        return value.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
    }

    private String requireText(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, message);
        }
        return value.trim();
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private List<BlogPost> sortedNewestFirst(List<BlogPost> posts) {
        List<BlogPost> sorted = new ArrayList<>(posts);
        Comparator<LocalDateTime> dateOrder = Comparator.nullsLast(Comparator.<LocalDateTime>reverseOrder());
        Comparator<Long> idOrder = Comparator.nullsLast(Comparator.<Long>reverseOrder());
        sorted.sort(Comparator.comparing(BlogPost::getCreatedAt, dateOrder)
                .thenComparing(BlogPost::getId, idOrder));
        return sorted;
    }

    private String format(LocalDateTime value) {
        return value == null ? null : value.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
    }

    private BlogResponse toResponse(BlogPost post) {
        MediaAsset cover = post.getCoverMedia();
        return new BlogResponse(
                post.getId(),
                post.getTitle(),
                post.getSlug(),
                post.getExcerpt(),
                post.getContent(),
                cover == null ? null : cover.getId(),
                cover == null ? null : cover.getPublicUrl(),
                post.isPublished(),
                format(post.getPublishedAt()),
                format(post.getCreatedAt()));
    }
}
