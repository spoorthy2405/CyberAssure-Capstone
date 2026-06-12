package com.cyberassure.cyberassureproject.controller;

import com.cyberassure.cyberassureproject.dto.CreateSubscriptionRequest;
import com.cyberassure.cyberassureproject.dto.UnderwriterDecisionRequest;
import com.cyberassure.cyberassureproject.dto.CopilotSuggestion;
import com.cyberassure.cyberassureproject.dto.DocSummaryResult;
import com.cyberassure.cyberassureproject.entity.PolicySubscription;
import com.cyberassure.cyberassureproject.service.PolicySubscriptionService;
import com.cyberassure.cyberassureproject.service.UnderwriterCopilotService;
import com.cyberassure.cyberassureproject.service.DocumentSummarizerService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/subscriptions")
@RequiredArgsConstructor
public class PolicySubscriptionController {

    private final PolicySubscriptionService service;
    private final UnderwriterCopilotService copilotService;
    private final DocumentSummarizerService summarizerService;

    @PreAuthorize("hasRole('CUSTOMER')")
    @PostMapping
    public ResponseEntity<PolicySubscription> subscribe(@RequestBody CreateSubscriptionRequest request) {
        return ResponseEntity.ok(service.subscribe(request));
    }

    @PreAuthorize("hasRole('CUSTOMER')")
    @GetMapping("/my")
    public ResponseEntity<List<PolicySubscription>> getMySubscriptions(java.security.Principal principal) {
        return ResponseEntity.ok(service.getSubscriptionsByCustomer(principal.getName()));
    }

    @PreAuthorize("hasRole('UNDERWRITER')")
    @PutMapping("/{id}/review")
    public ResponseEntity<PolicySubscription> review(
            @PathVariable Long id, @RequestBody UnderwriterDecisionRequest request) {
        return ResponseEntity.ok(service.reviewSubscription(id, request));
    }

    @PreAuthorize("hasRole('UNDERWRITER')")
    @GetMapping
    public ResponseEntity<List<PolicySubscription>> getAllSubscriptions() {
        return ResponseEntity.ok(service.getAllSubscriptions());
    }

    @PreAuthorize("hasRole('UNDERWRITER')")
    @GetMapping("/assigned-to-me")
    public ResponseEntity<List<PolicySubscription>> getMyAssigned(java.security.Principal principal) {
        return ResponseEntity.ok(service.getAssignedToMe(principal.getName()));
    }

    @PreAuthorize("hasRole('CUSTOMER')")
    @PostMapping("/{id}/pay")
    public ResponseEntity<PolicySubscription> paySubscription(@PathVariable Long id) {
        return ResponseEntity.ok(service.paySubscription(id));
    }

    @PreAuthorize("hasRole('UNDERWRITER')")
    @GetMapping("/{id}/copilot-analyze")
    public ResponseEntity<CopilotSuggestion> copilotAnalyze(@PathVariable Long id) {
        return ResponseEntity.ok(copilotService.analyzeApplication(id));
    }

    @PreAuthorize("hasRole('UNDERWRITER')")
    @GetMapping("/{id}/summarize-docs")
    public ResponseEntity<List<DocSummaryResult>> summarizeDocs(@PathVariable Long id) {
        return ResponseEntity.ok(summarizerService.summarizeDocuments(id));
    }
}