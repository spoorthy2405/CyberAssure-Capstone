package com.cyberassure.cyberassureproject.service;

import com.cyberassure.cyberassureproject.dto.DocSummaryResult;
import com.cyberassure.cyberassureproject.entity.PolicySubscription;
import com.cyberassure.cyberassureproject.entity.RiskAssessment;
import com.cyberassure.cyberassureproject.exception.ResourceNotFoundException;
import com.cyberassure.cyberassureproject.repository.PolicySubscriptionRepository;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.model.Media;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeType;
import org.springframework.util.MimeTypeUtils;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;

/**
 * UPGRADED: Now uses Gemini Multimodal (Vision) to physically READ the uploaded documents
 * instead of hallucinating summaries from just the filename.
 *
 * Supported formats for Vision: PNG, JPEG, PDF
 * Fallback (text-only prompt): DOCX, XLSX, and unknown types.
 *
 * Caching: Summaries are persisted in `aiDocSummaries` column on PolicySubscription
 * to avoid re-calling the API on repeated requests.
 */
@Service
public class DocumentSummarizerService {

    private final ChatClient chatClient;
    private final PolicySubscriptionRepository subscriptionRepository;

    public DocumentSummarizerService(
            ChatClient.Builder chatClientBuilder,
            PolicySubscriptionRepository subscriptionRepository) {
        this.chatClient = chatClientBuilder.build();
        this.subscriptionRepository = subscriptionRepository;
    }

    public List<DocSummaryResult> summarizeDocuments(Long subscriptionId) {
        PolicySubscription sub = subscriptionRepository.findById(subscriptionId)
                .orElseThrow(() -> new ResourceNotFoundException("Subscription not found: " + subscriptionId));

        // ── Cache hit: return persisted summaries if already generated ──
        if (sub.getAiDocSummaries() != null && !sub.getAiDocSummaries().isBlank()) {
            try {
                com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
                return mapper.readValue(sub.getAiDocSummaries(),
                        mapper.getTypeFactory().constructCollectionType(List.class, DocSummaryResult.class));
            } catch (Exception e) {
                System.err.println("[DocSummarizer] Cache parse failed for sub#" + subscriptionId + ": " + e.getMessage());
                // Fall through to re-generate
            }
        }

        RiskAssessment risk = sub.getRiskAssessment();
        String industry    = sub.getCustomer() != null ? nvl(sub.getCustomer().getIndustry()) : "IT";
        String policyName  = sub.getPolicy()   != null ? sub.getPolicy().getPolicyName()      : "Cyber Insurance";

        List<DocSummaryResult> results = new ArrayList<>();

        if (risk == null || risk.getProofDocumentPaths() == null || risk.getProofDocumentPaths().isBlank()) {
            return results;
        }

        for (String rawPath : risk.getProofDocumentPaths().split(",")) {
            String path = rawPath.trim();
            if (path.isEmpty()) continue;

            Path filePath    = Paths.get(path).toAbsolutePath().normalize();
            String rawName   = filePath.getFileName().toString();
            String display   = rawName.replaceFirst("^\\d+_", "");
            String fileType  = detectFileType(display);

            DocSummaryResult summary = summarizeSingleDocument(filePath, display, fileType, industry, policyName, subscriptionId);
            results.add(summary);
        }

        // ── Persist results for future cache hits ──
        if (!results.isEmpty()) {
            try {
                com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
                sub.setAiDocSummaries(mapper.writeValueAsString(results));
                subscriptionRepository.save(sub);
            } catch (Exception e) {
                System.err.println("[DocSummarizer] Persistence failed for sub#" + subscriptionId + ": " + e.getMessage());
            }
        }

        return results;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Core: Multimodal summarization
    // ─────────────────────────────────────────────────────────────────────────

    private DocSummaryResult summarizeSingleDocument(
            Path filePath, String displayName, String fileType,
            String industry, String policyName, Long subscriptionId) {

        String systemPrompt = """
                You are an expert Cyber Insurance Document Analyst working for an underwriter.
                You will be given the ACTUAL CONTENT of a proof document submitted by a customer.
                Your job is to read it carefully and produce a professional underwriting analysis.

                Respond ONLY with a raw JSON object (no markdown fences, no extra text):
                {
                  "summary": "<2-3 sentence factual description of what this document IS and what it PROVES>",
                  "keyFindings": "<bullet-point list: specific facts the underwriter should note from the document's content>",
                  "riskImplication": "<1-2 sentences: what this document means for the overall cyber insurance risk>"
                }

                Be factual and specific to the document's actual content. Do not guess or hallucinate.
                """;

        MimeType mimeType = resolveMimeType(fileType);

        try {
            String rawJson;

            if (mimeType != null && Files.exists(filePath) && Files.isReadable(filePath)) {
                // ── MULTIMODAL PATH: Send actual file bytes to Gemini Vision ──
                byte[] fileBytes = Files.readAllBytes(filePath);
                System.out.println("[DocSummarizer] Multimodal call for '" + displayName + "' (" + fileBytes.length + " bytes, " + mimeType + ")");

                String userText = String.format(
                        "Please analyse this document.\n" +
                        "Context: Customer Industry=%s | Applied Policy=%s | Application CA-%d\n" +
                        "Document filename: %s",
                        industry, policyName, subscriptionId, displayName);

                // Spring AI M4 Media requires a Spring Resource, not raw bytes
                ByteArrayResource fileResource = new ByteArrayResource(fileBytes);
                Media media = new Media(mimeType, fileResource);
                UserMessage userMessage = new UserMessage(userText, List.of(media));

                rawJson = chatClient.prompt()
                        .system(systemPrompt)
                        .messages(userMessage)
                        .call()
                        .content();

            } else {
                // ── FALLBACK PATH: No Vision for DOCX/XLSX or missing file — use name+context only ──
                System.out.println("[DocSummarizer] Fallback (no Vision) for '" + displayName + "' (type=" + fileType + ", exists=" + Files.exists(filePath) + ")");

                String userText = String.format(
                        "Analyse this submitted proof document for a cyber insurance application.\n" +
                        "Document filename: %s\n" +
                        "File type: %s\n" +
                        "Customer industry: %s\n" +
                        "Applied policy: %s\n" +
                        "Application ID: CA-%d\n\n" +
                        "Note: File content could not be read directly. Base your analysis on the document type and context.",
                        displayName, fileType, industry, policyName, subscriptionId);

                rawJson = chatClient.prompt()
                        .system(systemPrompt)
                        .user(userText)
                        .call()
                        .content();
            }

            return parseDocSummary(rawJson, displayName, fileType);

        } catch (IOException ioEx) {
            System.err.println("[DocSummarizer] File read error for '" + displayName + "': " + ioEx.getMessage());
            return fallbackResult(displayName, fileType, "Document file could not be read from disk. Please re-upload.");
        } catch (Exception e) {
            System.err.println("[DocSummarizer] AI call failed for '" + displayName + "': " + e.getMessage());
            return fallbackResult(displayName, fileType, "AI analysis failed. Please review this document manually.");
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // JSON Parser
    // ─────────────────────────────────────────────────────────────────────────

    private DocSummaryResult parseDocSummary(String rawJson, String displayName, String fileType) {
        try {
            // Strip any stray markdown fences the model might add
            String extracted = rawJson;
            int start = rawJson.indexOf('{');
            int end   = rawJson.lastIndexOf('}');
            if (start >= 0 && end > start) {
                extracted = rawJson.substring(start, end + 1);
            }

            com.fasterxml.jackson.databind.ObjectMapper mapper =
                    com.fasterxml.jackson.databind.json.JsonMapper.builder()
                            .configure(com.fasterxml.jackson.databind.DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false)
                            .configure(com.fasterxml.jackson.databind.MapperFeature.ACCEPT_CASE_INSENSITIVE_PROPERTIES, true)
                            .build();

            java.util.Map<?, ?> map = mapper.readValue(extracted, java.util.Map.class);
            String summary        = getString(map, "summary");
            String keyFindings    = getString(map, "keyFindings", "key_findings", "findings");
            String riskImplication = getString(map, "riskImplication", "risk_implication", "riskimplication");

            return new DocSummaryResult(displayName, fileType, summary, keyFindings, riskImplication);

        } catch (Exception e) {
            System.err.println("[DocSummarizer] JSON parse failed for '" + displayName + "': " + e.getMessage());
            // Return raw text truncated rather than losing everything
            String raw = rawJson != null ? (rawJson.length() > 400 ? rawJson.substring(0, 400) + "…" : rawJson) : "No response";
            return new DocSummaryResult(displayName, fileType, raw, "Manual inspection required.", "Impact unknown — review document directly.");
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Map file type to a MIME type that Gemini Vision supports.
     * Returns null for unsupported types (triggers fallback path).
     */
    private MimeType resolveMimeType(String fileType) {
        return switch (fileType) {
            case "PDF Document"   -> MimeTypeUtils.parseMimeType("application/pdf");
            case "Image (PNG)"    -> MimeTypeUtils.IMAGE_PNG;
            case "Image (JPEG)"   -> MimeTypeUtils.IMAGE_JPEG;
            default               -> null; // DOCX, XLSX etc. — no Vision support
        };
    }

    private String detectFileType(String filename) {
        String lower = filename.toLowerCase();
        if (lower.endsWith(".pdf"))                                       return "PDF Document";
        if (lower.endsWith(".png"))                                       return "Image (PNG)";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg"))            return "Image (JPEG)";
        if (lower.endsWith(".doc") || lower.endsWith(".docx"))            return "Word Document";
        if (lower.endsWith(".xls") || lower.endsWith(".xlsx"))            return "Spreadsheet";
        return "Document";
    }

    private String getString(java.util.Map<?, ?> map, String... keys) {
        for (String key : keys) {
            Object val = map.get(key);
            if (val != null) return val.toString();
        }
        return "Not available";
    }

    private DocSummaryResult fallbackResult(String displayName, String fileType, String reason) {
        return new DocSummaryResult(displayName, fileType, reason, "Manual inspection required.", "Impact unknown — review directly.");
    }

    private String nvl(Object o) { return o == null ? "Not specified" : String.valueOf(o); }
}
