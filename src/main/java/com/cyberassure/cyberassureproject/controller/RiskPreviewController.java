package com.cyberassure.cyberassureproject.controller;

import com.cyberassure.cyberassureproject.dto.CreateRiskAssessmentRequest;
import com.cyberassure.cyberassureproject.service.RiskAssessmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/risk")
@RequiredArgsConstructor
public class RiskPreviewController {

    private final RiskAssessmentService riskAssessmentService;

    /**
     * Preview risk score and estimated premium WITHOUT persisting to the database.
     * Allows customers to simulate and optimize their security posture before submitting.
     */
    @PreAuthorize("hasRole('CUSTOMER')")
    @PostMapping("/preview")
    public ResponseEntity<Map<String, Object>> previewRisk(
            @RequestBody CreateRiskAssessmentRequest request) {

        Map<String, Object> preview = riskAssessmentService.calculateRiskPreview(request);
        return ResponseEntity.ok(preview);
    }
}
