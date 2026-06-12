package com.cyberassure.cyberassureproject.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class CopilotSuggestion {
    private Integer riskScore;
    private BigDecimal suggestedPremium;
    private BigDecimal coverageAmount;
    private BigDecimal policyLimit;
    private BigDecimal deductible;
    private Integer tenureMonths;
    private String underwriterNotes;
    private String exclusions;
    private List<String> reasoning;  // Gemini returns this as a JSON array
    
    // Enterprise Extensions
    private List<String> riskDrivers;         // e.g. ["+15 No MFA", "-10 Encryption Present"]
    private Integer confidenceScore;          // e.g. 92
    private String evidenceStrength;          // e.g. "Strong" / "Medium" / "Weak"
    private String coverageJustification;     // Narrative on why this coverage is recommended
    private List<String> improvementRoadmap;  // e.g. ["Implement MFA: 12% reduction | save ₹45k"]
    private List<String> scenarioComparison;  // e.g. ["Current: ₹3,00,000", "Add MFA: ₹2,40,000"]
    private String executiveNarrative;        // Detailed risks & controls summary narrative
}

