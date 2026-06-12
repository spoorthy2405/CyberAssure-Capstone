package com.cyberassure.cyberassureproject.controller;

import com.cyberassure.cyberassureproject.service.EnterpriseReportService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reports")
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class EnterpriseReportController {

    private final EnterpriseReportService reportService;

    public EnterpriseReportController(EnterpriseReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/subscription/{id}/evidence-pack")
    public ResponseEntity<String> downloadEvidencePack(@PathVariable Long id) {
        String report = reportService.generateEvidencePack(id);
        String filename = "CA-" + id + "-Evidence-Pack.md";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.TEXT_MARKDOWN)
                .body(report);
    }

    @GetMapping("/subscription/{id}/underwriting-report")
    public ResponseEntity<String> downloadUnderwritingReport(
            @PathVariable Long id,
            @RequestParam(required = false) Integer riskScore,
            @RequestParam(required = false) Double premium,
            @RequestParam(required = false) Double coverage,
            @RequestParam(required = false) Double limit,
            @RequestParam(required = false) Double deductible,
            @RequestParam(required = false) Integer tenure,
            @RequestParam(required = false) String exclusions,
            @RequestParam(required = false) String notes) {
        String report = reportService.generateUnderwritingReport(id, riskScore, premium, coverage, limit, deductible, tenure, exclusions, notes);
        String filename = "CA-" + id + "-Underwriting-Decision.md";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.TEXT_MARKDOWN)
                .body(report);
    }

    @GetMapping("/subscription/{id}/audit-trail")
    public ResponseEntity<String> downloadAuditTrail(@PathVariable Long id) {
        String report = reportService.generateAuditTrail(id);
        String filename = "CA-" + id + "-AI-Audit-Trail.md";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.TEXT_MARKDOWN)
                .body(report);
    }
}
