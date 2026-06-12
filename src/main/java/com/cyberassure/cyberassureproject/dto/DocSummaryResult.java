package com.cyberassure.cyberassureproject.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class DocSummaryResult {
    private String filename;    // Display name of the document
    private String fileType;    // "PDF", "IMAGE", etc.
    private String summary;     // AI-generated summary
    private String keyFindings; // Key underwriting-relevant points
    private String riskImplication; // What this means for risk
}
