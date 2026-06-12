package com.cyberassure.cyberassureproject.service;

import com.cyberassure.cyberassureproject.dto.CreateRiskAssessmentRequest;
import com.cyberassure.cyberassureproject.entity.RiskAssessment;
import com.cyberassure.cyberassureproject.entity.User;
import com.cyberassure.cyberassureproject.exception.ResourceNotFoundException;
import com.cyberassure.cyberassureproject.repository.RiskAssessmentRepository;
import com.cyberassure.cyberassureproject.repository.UserRepository;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class RiskAssessmentService {

    private final RiskAssessmentRepository repository;
    private final UserRepository userRepository;
    private final ChatClient chatClient;

    public RiskAssessmentService(RiskAssessmentRepository repository, UserRepository userRepository, ChatClient.Builder chatClientBuilder) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.chatClient = chatClientBuilder.build();
    }

    public RiskAssessment submitRisk(CreateRiskAssessmentRequest request) {

        String email = SecurityContextHolder.getContext()
                .getAuthentication()
                .getName();

        User customer = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Authenticated user not found. Please log in again."));

        int score = calculateRiskScoreWithAI(request);
        String level = determineRiskLevel(score);

        RiskAssessment assessment = RiskAssessment.builder()
                .customer(customer)
                .firewallEnabled(request.getFirewallEnabled())
                .encryptionEnabled(request.getEncryptionEnabled())
                .backupAvailable(request.getBackupAvailable())
                .mfaEnabled(request.getMfaEnabled())
                .previousIncidentCount(request.getPreviousIncidentCount())
                .employeeCount(request.getEmployeeCount())
                .annualRevenue(request.getAnnualRevenue())
                .riskScore(score)
                .riskLevel(level)
                .build();

        return repository.save(assessment);
    }

    private int calculateRiskScoreWithAI(CreateRiskAssessmentRequest request) {
        String systemPrompt = """
                You are an advanced Cybersecurity Risk Underwriting Engine.
                Analyze the security controls and company metrics provided by the applicant, and calculate a single integer risk score between 15 and 100.
                
                Risk Score Guide:
                - 15 to 40 (Low Risk): Highly secure. Firewall, MFA, encryption, and backups are mostly enabled. No or minimal prior incidents.
                - 41 to 70 (Medium Risk): Moderate security. Some active controls, but gaps exist or moderate prior incidents reported.
                - 71 to 100 (High Risk): Significant gaps in basic security controls (like missing MFA/Firewall) or high frequency of prior incidents.
                
                Respond with ONLY a single integer containing the final calculated risk score. Do not write any other explanation or words.
                """;

        String userPrompt = String.format(
                "Firewall Active: %s\nData Encryption Active: %s\nImmutable Backups: %s\nMFA Active: %s\nISO 27001 Certified: %s\nDedicated Data Privacy Officer: %s\nPrevious Cyber Incidents (Last 5 Yrs): %d\nEmployee Count: %d\nDeclared Annual Revenue (INR): %.2f",
                yn(request.getFirewallEnabled()),
                yn(request.getEncryptionEnabled()),
                yn(request.getBackupAvailable()),
                yn(request.getMfaEnabled()),
                yn(request.getIso27001Certified()),
                yn(request.getHasDataPrivacyOfficer()),
                request.getPreviousIncidentCount() != null ? request.getPreviousIncidentCount() : 0,
                request.getEmployeeCount() != null ? request.getEmployeeCount() : 50,
                request.getAnnualRevenue() != null ? request.getAnnualRevenue() : 5000000.0
        );

        try {
            String rawResponse = chatClient.prompt()
                    .system(systemPrompt)
                    .user(userPrompt)
                    .call()
                    .content();

            String cleanResponse = rawResponse.replaceAll("[^0-9]", "").trim();
            if (!cleanResponse.isEmpty()) {
                int score = Integer.parseInt(cleanResponse);
                return Math.max(15, Math.min(100, score));
            }
        } catch (Exception e) {
            System.err.println("[Risk Engine] AI calculation failed, using rule-based fallback: " + e.getMessage());
        }

        // Rule-based Fallback
        int score = 100;
        if (Boolean.TRUE.equals(request.getFirewallEnabled())) score -= 20;
        if (Boolean.TRUE.equals(request.getEncryptionEnabled())) score -= 20;
        if (Boolean.TRUE.equals(request.getBackupAvailable())) score -= 15;
        if (Boolean.TRUE.equals(request.getMfaEnabled())) score -= 25;
        if (Boolean.TRUE.equals(request.getIso27001Certified())) score -= 15;
        if (Boolean.TRUE.equals(request.getHasDataPrivacyOfficer())) score -= 10;
        if (request.getPreviousIncidentCount() != null) score += request.getPreviousIncidentCount() * 15;
        return Math.max(15, Math.min(100, score));
    }

    private String determineRiskLevel(int score) {
        if (score <= 40) return "LOW";
        if (score <= 70) return "MEDIUM";
        return "HIGH";
    }

    private String yn(Boolean b) {
        return Boolean.TRUE.equals(b) ? "YES" : "NO";
    }

    /**
     * Preview risk score and estimated premium WITHOUT persisting.
     * Calls the same AI engine but returns a Map instead of saving to DB.
     */
    public java.util.Map<String, Object> calculateRiskPreview(CreateRiskAssessmentRequest request) {
        int score = calculateRiskScoreWithAI(request);
        String level = determineRiskLevel(score);

        // Calculate estimated premium multipliers
        double multiplier = switch (level) {
            case "LOW" -> 1.0;
            case "MEDIUM" -> 1.3;
            case "HIGH" -> 1.7;
            default -> 1.0;
        };

        // Calculate savings from enabled controls
        double basePremium = 300000; // Default base for preview
        double savings = 0;
        if (Boolean.TRUE.equals(request.getFirewallEnabled())) savings += basePremium * 0.08;
        if (Boolean.TRUE.equals(request.getEncryptionEnabled())) savings += basePremium * 0.08;
        if (Boolean.TRUE.equals(request.getBackupAvailable())) savings += basePremium * 0.08;
        if (Boolean.TRUE.equals(request.getMfaEnabled())) savings += basePremium * 0.12;
        if (Boolean.TRUE.equals(request.getIso27001Certified())) savings += basePremium * 0.10;
        if (Boolean.TRUE.equals(request.getHasDataPrivacyOfficer())) savings += basePremium * 0.05;

        double estimatedPremium = Math.max(50000, Math.round(basePremium * multiplier - savings));

        java.util.Map<String, Object> preview = new java.util.HashMap<>();
        preview.put("riskScore", score);
        preview.put("riskLevel", level);
        preview.put("estimatedPremium", estimatedPremium);
        preview.put("multiplier", multiplier);
        preview.put("savings", Math.round(savings));
        preview.put("aiPowered", true);
        return preview;
    }

    public List<RiskAssessment> getAll() {
        return repository.findAll();
    }
}