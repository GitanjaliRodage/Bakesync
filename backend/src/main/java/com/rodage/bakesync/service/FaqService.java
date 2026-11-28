package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.content.FaqRequest;
import com.rodage.bakesync.dto.content.FaqResponse;
import com.rodage.bakesync.entity.Faq;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.FaqRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class FaqService {

    private final FaqRepository faqRepository;
    private final AuditService auditService;

    public FaqService(FaqRepository faqRepository, AuditService auditService) {
        this.faqRepository = faqRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<FaqResponse> listPublic() {
        return faqRepository.findAllByActiveTrueOrderByDisplayOrderAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FaqResponse> listAdmin() {
        return sortedByDisplayOrder(faqRepository.findAll()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public FaqResponse create(FaqRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "FAQ details are required");
        }
        Faq faq = new Faq();
        applyRequest(faq, request);
        Faq saved = faqRepository.save(faq);
        auditService.record("CREATE", "Faq", saved.getId(),
                "displayOrder=" + saved.getDisplayOrder() + ";active=" + saved.isActive());
        return toResponse(saved);
    }

    @Transactional
    public FaqResponse update(Long id, FaqRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "FAQ details are required");
        }
        Faq faq = findEntity(id);
        applyRequest(faq, request);
        Faq saved = faqRepository.save(faq);
        auditService.record("UPDATE", "Faq", saved.getId(),
                "displayOrder=" + saved.getDisplayOrder() + ";active=" + saved.isActive());
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        Faq faq = findEntity(id);
        faqRepository.delete(faq);
        auditService.record("DELETE", "Faq", id, "question=" + faq.getQuestion());
    }

    private Faq findEntity(Long id) {
        if (id == null) {
            throw new ResourceNotFoundException("FAQ not found");
        }
        return faqRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("FAQ not found"));
    }

    private void applyRequest(Faq faq, FaqRequest request) {
        faq.setQuestion(requireText(request.question(), "Question is required"));
        faq.setAnswer(requireText(request.answer(), "Answer is required"));
        faq.setDisplayOrder(request.displayOrder() == null ? 0 : request.displayOrder());
        faq.setActive(request.active());
    }

    private String requireText(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, message);
        }
        return value.trim();
    }

    private List<Faq> sortedByDisplayOrder(List<Faq> faqs) {
        List<Faq> sorted = new ArrayList<>(faqs);
        Comparator<Integer> displayOrder = Comparator.nullsLast(Comparator.<Integer>naturalOrder());
        Comparator<Long> idOrder = Comparator.nullsLast(Comparator.<Long>naturalOrder());
        sorted.sort(Comparator.comparing(Faq::getDisplayOrder, displayOrder)
                .thenComparing(Faq::getId, idOrder));
        return sorted;
    }

    private FaqResponse toResponse(Faq faq) {
        return new FaqResponse(
                faq.getId(),
                faq.getQuestion(),
                faq.getAnswer(),
                faq.getDisplayOrder(),
                faq.isActive());
    }
}
