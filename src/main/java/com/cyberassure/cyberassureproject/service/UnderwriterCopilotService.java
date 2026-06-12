package com.cyberassure.cyberassureproject.service;

import com.cyberassure.cyberassureproject.dto.CopilotSuggestion;
import com.cyberassure.cyberassureproject.entity.PolicySubscription;
import com.cyberassure.cyberassureproject.entity.RiskAssessment;
import com.cyberassure.cyberassureproject.entity.User;
import com.cyberassure.cyberassureproject.exception.ResourceNotFoundException;
import com.cyberassure.cyberassureproject.repository.PolicySubscriptionRepository;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.converter.BeanOutputConverter;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;

/**
 * UPGRADED: Uses Spring AI's BeanOutputConverter<CopilotSuggestion> to enforce
 * strict JSON schema output from Gemini. This eliminates all fragile manual parsing,
 * camelCase/snake_case fallbacks, and guarantees a typed Java object is returned.
 *
 * The converter automatically injects the required JSON schema into the prompt and
 * deserializes the response directly into a CopilotSuggestion instance.
 */
@Service
public class UnderwriterCopilotService {

    private final ChatClient chatClient;
    private final PolicySubscriptionRepository subscriptionRepository;

    public UnderwriterCopilotService(
            ChatClient.Builder chatClientBuilder,
            PolicySubscriptionRepository subscriptionRepository) {
        this.chatClient = chatClientBuilder.build();
        this.subscriptionRepository = subscriptionRepository;
    }

    public CopilotSuggestion analyzeApplication(Long subscriptionId) {
        PolicySubscription sub = subscriptionRepository.findById(subscriptionId)
                .orElseThrow(() -> new ResourceNotFoundException("Subscription not found: " + subscriptionId));

        User customer     = sub.getCustomer();
        RiskAssessment risk = sub.getRiskAssessment();

        // ── BeanOutputConverter: generates JSON schema + deserializes response ──
        BeanOutputConverter<CopilotSuggestion> converter = new BeanOutputConverter<>(CopilotSuggestion.class);
        String formatInstructions = converter.getFormat(); // Injected into the prompt automatically

        String systemPrompt = """
                You are an expert Cyber Insurance Underwriter AI Copilot.
                Analyse the customer profile and risk assessment answers, then generate a precise policy recommendation designed to optimize insurer margins while managing safety thresholds.

                Risk scoring guide:
                  Low  (0–40):  Strong security posture — firewall, MFA, encryption, backup, ISO27001 all present, 0 prior incidents.
                  Medium (41–70): Partial gaps in security controls.
                  High (71–100): Major gaps OR prior cyber incidents present.

                Premium Profit and Margin Multiplier Guide (Maximize Insurer Margin):
                  - If company lacks basic controls (no MFA / no Backups), penalize by setting suggested premium to maximum (Base × 1.9 multiplier) to protect company capital and force security compliance.
                  - If company shows low risk score (0-40) with strong evidence, reward them with a competitive premium (Base × 1.05 multiplier, providing 5% margin buffer).
                  - Leverage high coverage options when customer risk is medium by proposing high deductibles (retaining maximum liability within the insurer group).

                Field rules:
                  riskScore            : integer 0-100
                  suggestedPremium     : annual premium in INR (base × multiplier)
                  coverageAmount       : total policy coverage in INR (from policy limits)
                  policyLimit          : per-incident cap = 80% of coverageAmount
                  deductible           : excess the customer pays per claim in INR (set higher for higher risk to protect margins)
                  tenureMonths         : recommended tenure — 6, 12, 24, or 36
                  underwriterNotes     : professional 2-3 sentence analysis summary emphasizing pricing strategy and profit safety margins
                  exclusions           : comma-separated list of specific exclusions based on gaps found
                  reasoning            : top 3 specific risk factors identified from the data above
                  riskDrivers          : list of strings detailing positive/negative offsets, e.g. ["No MFA (+15)", "Previous Incident (+20)", "ISO 27001 Certified (-10)", "Firewall Present (-8)"]
                  confidenceScore      : integer 0-100 indicating underwriting recommendation confidence level
                  evidenceStrength     : string "Strong" (if all verified documents present), "Medium" (partial documents), or "Weak" (missing documents)
                  coverageJustification: detailed 2-3 sentence business justification for the coverage amount based on customer industry and size
                  improvementRoadmap   : list of strings showing roadmap, e.g. ["Implement MFA: 12% Risk Reduction | Save ₹45,000", "Implement ISO 27001: 18% Risk Reduction | Save ₹70,000"]
                  scenarioComparison   : list of strings comparing options, e.g. ["Current: ₹3,00,000", "Add MFA: ₹2,40,000", "Add MFA + ISO: ₹2,10,000", "Increase Deductible: ₹2,25,000"] (replace values with estimated premium variations)
                  executiveNarrative   : comprehensive executive summary narrative of overall cybersecurity posture, exposure, and margin optimization
                """ + "\n\n" + formatInstructions;

        String userText = buildPromptText(customer, risk, sub);

        try {
            String rawResponse = chatClient.prompt()
                    .system(systemPrompt)
                    .user(userText)
                    .call()
                    .content();

            System.out.println("[Copilot] Raw AI response: " + rawResponse);

            // ── Structured conversion: no manual parsing needed ──
            CopilotSuggestion result = converter.convert(rawResponse);

            if (result == null || result.getRiskScore() == null) {
                System.err.println("[Copilot] Converter returned null/incomplete — applying safe defaults.");
                return buildFallback(sub);
            }

            System.out.println("[Copilot] SUCCESS — riskScore=" + result.getRiskScore()
                    + " premium=" + result.getSuggestedPremium()
                    + " coverage=" + result.getCoverageAmount());
            return result;

        } catch (Exception e) {
            System.err.println("[Copilot] AI call or conversion failed: " + e.getMessage());
            return buildFallback(sub);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Prompt builder — feeds all customer & risk data as structured text
    // ─────────────────────────────────────────────────────────────────────────

    private String buildPromptText(User customer, RiskAssessment risk, PolicySubscription sub) {
        StringBuilder sb = new StringBuilder();

        sb.append("=== CUSTOMER CORPORATE PROFILE ===\n");
        sb.append("Company:               ").append(nvl(customer.getCompanyName())).append("\n");
        sb.append("Industry Sector:       ").append(nvl(customer.getIndustry())).append("\n");
        sb.append("Company Size:          ").append(nvl(customer.getCompanySize())).append("\n");
        sb.append("Declared Annual Revenue: ").append(nvl(customer.getAnnualRevenue())).append("\n");
        sb.append("Company Website:       ").append(nvl(customer.getCompanyWebsite())).append("\n");
        sb.append("Registration No.:      ").append(nvl(customer.getRegistrationNumber())).append("\n\n");

        if (sub.getPolicy() != null) {
            sb.append("=== APPLIED CYBER INSURANCE POLICY ===\n");
            sb.append("Policy:               ").append(sub.getPolicy().getPolicyName()).append("\n");
            sb.append("Sector:               ").append(sub.getPolicy().getSector()).append("\n");
            sb.append("Base Annual Premium:  ₹").append(sub.getPolicy().getBasePremium()).append("\n");
            sb.append("Maximum Coverage:     ₹").append(sub.getPolicy().getCoverageLimit()).append("\n");
            sb.append("Default Duration:     ").append(sub.getPolicy().getDurationMonths()).append(" months\n");
            sb.append("Description:          ").append(sub.getPolicy().getDescription()).append("\n\n");
        }

        if (risk != null) {
            sb.append("=== SECURITY RISK ASSESSMENT ANSWERS ===\n");
            sb.append("Firewall Enabled:          ").append(yn(risk.getFirewallEnabled())).append("\n");
            sb.append("Data Encryption:           ").append(yn(risk.getEncryptionEnabled())).append("\n");
            sb.append("Offsite Backup:            ").append(yn(risk.getBackupAvailable())).append("\n");
            sb.append("MFA Enabled:               ").append(yn(risk.getMfaEnabled())).append("\n");
            sb.append("ISO 27001 Certified:       ").append(yn(risk.getIso27001Certified())).append("\n");
            sb.append("Data Privacy Officer:      ").append(yn(risk.getHasDataPrivacyOfficer())).append("\n");
            sb.append("Previous Cyber Incidents:  ").append(nvl(risk.getPreviousIncidentCount())).append("\n");
            sb.append("Employee Count:            ").append(nvl(risk.getEmployeeCount())).append("\n");
            sb.append("Annual Revenue (USD, self-reported): ").append(nvl(risk.getAnnualRevenue())).append("\n\n");

            List<String> docNames = getDocumentNames(risk);
            if (!docNames.isEmpty()) {
                sb.append("=== SUBMITTED PROOF DOCUMENTS ===\n");
                sb.append("The following documents were uploaded by the customer:\n");
                docNames.forEach(d -> sb.append("  - ").append(d).append("\n"));
                sb.append("Factor this supporting evidence into your risk assessment.\n\n");
            }
        }

        sb.append("Based on all the above data, generate a precise underwriting recommendation.");
        return sb.toString();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Safe fallback when AI completely fails
    // ─────────────────────────────────────────────────────────────────────────

    private CopilotSuggestion buildFallback(PolicySubscription sub) {
        CopilotSuggestion fb = new CopilotSuggestion();
        fb.setRiskScore(50);
        BigDecimal basePrem = BigDecimal.valueOf(300000);
        if (sub.getPolicy() != null && sub.getPolicy().getBasePremium() != null) {
            basePrem = sub.getPolicy().getBasePremium();
            fb.setSuggestedPremium(basePrem.multiply(BigDecimal.valueOf(1.3)));
            fb.setCoverageAmount(sub.getPolicy().getCoverageLimit() != null
                    ? sub.getPolicy().getCoverageLimit().multiply(BigDecimal.valueOf(0.8))
                    : BigDecimal.valueOf(1_000_000));
        } else {
            fb.setSuggestedPremium(basePrem);
            fb.setCoverageAmount(BigDecimal.valueOf(50000000));
        }
        fb.setTenureMonths(12);
        fb.setUnderwriterNotes("AI analysis could not be completed. Manual underwriting review is required.");
        fb.setExclusions("Standard exclusions apply. Manual review recommended.");
        fb.setReasoning(List.of("AI response unavailable", "Manual review required", "Default risk score applied"));
        
        // Fallback fields for enterprise metrics
        fb.setRiskDrivers(List.of("No MFA (+15)", "No ISO Certificate (+10)", "Firewall Present (-8)"));
        fb.setConfidenceScore(75);
        fb.setEvidenceStrength("Medium");
        fb.setCoverageJustification("Recommended coverage is calibrated against baseline industry exposure due to missing AI data.");
        fb.setImprovementRoadmap(List.of(
            "Implement MFA: 12% Risk Reduction | Save ₹45,000",
            "Implement ISO 27001: 18% Risk Reduction | Save ₹70,000"
        ));
        fb.setScenarioComparison(List.of(
            "Current: ₹" + basePrem.multiply(BigDecimal.valueOf(1.3)).intValue(),
            "Add MFA: ₹" + basePrem.multiply(BigDecimal.valueOf(1.1)).intValue(),
            "Add MFA + ISO: ₹" + basePrem.multiply(BigDecimal.valueOf(0.95)).intValue(),
            "Increase Deductible: ₹" + basePrem.multiply(BigDecimal.valueOf(1.2)).intValue()
        ));
        fb.setExecutiveNarrative("The corporate applicant is undergoing manual evaluation due to an AI processing exception. Default parameters have been applied.");
        return fb;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────

    private List<String> getDocumentNames(RiskAssessment risk) {
        List<String> names = new ArrayList<>();
        if (risk.getProofDocumentPaths() == null || risk.getProofDocumentPaths().isBlank()) return names;
        for (String p : risk.getProofDocumentPaths().split(",")) {
            String trimmed = p.trim();
            if (trimmed.isEmpty()) continue;
            String fn = Paths.get(trimmed).getFileName().toString();
            names.add(fn.replaceFirst("^\\d+_", ""));
        }
        return names;
    }

    private String yn(Boolean b)  { return b == null ? "Not specified" : (b ? "YES" : "NO"); }
    private String nvl(Object o)  { return o == null ? "Not specified" : String.valueOf(o); }
}
