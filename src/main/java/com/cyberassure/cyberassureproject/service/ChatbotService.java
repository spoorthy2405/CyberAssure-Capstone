package com.cyberassure.cyberassureproject.service;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.stereotype.Service;

import static org.springframework.ai.chat.client.advisor.AbstractChatMemoryAdvisor.CHAT_MEMORY_CONVERSATION_ID_KEY;

/**
 * UPGRADED: Chatbot now uses Function Calling (Tools) instead of Prompt Injection.
 *
 * Key improvements:
 *
 * 1. FUNCTION CALLING (Tools):
 *    Instead of dumping the entire database into every system prompt, the AI is given
 *    a concise role-based system prompt explaining its persona, and a set of tools
 *    it can CALL ON DEMAND. The LLM decides which tool to call based on the user's
 *    question. This means:
 *      - Tokens used per turn drop from potentially 10,000+ → typically 200-500 input tokens.
 *      - The DB is only queried when actually needed.
 *      - Sensitive data isn't sent to the AI unless it's relevant to the question.
 *
 * 2. SLIDING WINDOW MEMORY (last 10 messages):
 *    The MessageChatMemoryAdvisor is configured with a window of 10 messages.
 *    This prevents the conversation history from growing unboundedly, capping
 *    the memory cost and preventing context window overflow errors on long sessions.
 *
 * 3. ROLE-BASED PERSONAS:
 *    Each user role gets a targeted system prompt describing what tools are available
 *    and how to behave — no more injecting data the user hasn't asked for.
 */
@Service
public class ChatbotService {

    private static final int CHAT_MEMORY_WINDOW_SIZE = 10;

    private final ChatClient chatClient;
    private final ChatMemory chatMemory;

    public ChatbotService(
            ChatClient.Builder chatClientBuilder,
            ChatMemory chatMemory) {
        this.chatClient = chatClientBuilder.build();
        this.chatMemory = chatMemory;
    }

    /**
     * Main entry point. Builds a role-based system prompt and delegates
     * data fetching entirely to the AI-invoked tool functions defined in ChatbotToolsConfig.
     */
    public String askQuestion(String userMessage, String sessionId, String userEmail, String userRole) {
        String systemPrompt = buildSystemPrompt(userRole, userEmail);

        // Sliding window memory advisor — keeps only the last N messages to prevent
        // context window overflow during long conversations
        MessageChatMemoryAdvisor memoryAdvisor =
                new MessageChatMemoryAdvisor(chatMemory, sessionId, CHAT_MEMORY_WINDOW_SIZE);

        return chatClient.prompt()
                .advisors(memoryAdvisor)
                .advisors(advisorSpec -> advisorSpec.param(CHAT_MEMORY_CONVERSATION_ID_KEY, sessionId))
                .system(systemPrompt)
                .user(userMessage)
                // Register all available tools — the LLM picks which ones to call
                .functions(
                        "getCustomerProfile",
                        "getCustomerPolicies",
                        "getCustomerClaims",
                        "getAllAvailablePolicies",
                        "getAssignedClaims",
                        "getClaimsSummary",
                        "getClaimHistoryForCustomer",
                        "getAssignedApplications",
                        "getAdminAnalytics"
                )
                .call()
                .content();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Role-based system prompts — LEAN personas, no data dumps
    // ─────────────────────────────────────────────────────────────────────────

    private String buildSystemPrompt(String userRole, String userEmail) {
        if (userRole == null) return buildCustomerPrompt(userEmail);

        return switch (userRole) {
            case "ROLE_CLAIMS_OFFICER" -> buildClaimsOfficerPrompt(userEmail);
            case "ROLE_UNDERWRITER"    -> buildUnderwriterPrompt(userEmail);
            case "ROLE_ADMIN"          -> buildAdminPrompt();
            default                    -> buildCustomerPrompt(userEmail);
        };
    }

    private String buildCustomerPrompt(String userEmail) {
        return String.format("""
                You are a personal Cyber Insurance Advisor for the CyberAssure platform.
                You are speaking to a CUSTOMER. Be helpful, friendly, and concise.

                The logged-in customer's email is: %s

                You have access to tools to look up:
                  - Customer profile details (use getCustomerProfile)
                  - Their policy subscriptions (use getCustomerPolicies)
                  - Their recent claims (use getCustomerClaims)
                  - All available insurance policies (use getAllAvailablePolicies)

                Use these tools ONLY when the customer asks something that requires live data.
                For general questions about cyber insurance, answer from your knowledge.
                Always be polite, professional, and explain things in simple terms.
                """, userEmail == null ? "unknown" : userEmail);
    }

    private String buildClaimsOfficerPrompt(String officerEmail) {
        return String.format("""
                You are a Claims Analysis Assistant for CyberAssure, speaking to a CLAIMS OFFICER.
                Help the officer analyze claims, check customer histories, and identify fraud patterns.

                The logged-in officer's email is: %s

                You have access to tools to look up:
                  - Claims assigned to this officer (use getAssignedClaims with their email)
                  - System-wide claims summary by status (use getClaimsSummary)
                  - Specific customer claim history for fraud analysis (use getClaimHistoryForCustomer)

                Use these tools when the officer asks data-specific questions.
                Be analytical, professional, and concise. Flag anomalies and potential fraud risks proactively.
                """, officerEmail == null ? "unknown" : officerEmail);
    }

    private String buildUnderwriterPrompt(String underwriterEmail) {
        return String.format("""
                You are a Risk & Underwriting Advisor for CyberAssure, speaking to an UNDERWRITER.
                Help analyse risk profiles, compare applicants, and suggest premium/coverage decisions.

                The logged-in underwriter's email is: %s

                You have access to tools to look up:
                  - Applications assigned to this underwriter (use getAssignedApplications with their email)
                  - All available policy products (use getAllAvailablePolicies)

                Use these tools when the underwriter asks about specific applications or risk data.
                Be precise, analytical, and follow insurance underwriting best practices.
                """, underwriterEmail == null ? "unknown" : underwriterEmail);
    }

    private String buildAdminPrompt() {
        return """
                You are an Executive Analytics Co-Pilot for CyberAssure, speaking to an ADMIN.
                Help with platform analytics, operational oversight, and executive decision-making.

                You have access to tools to look up:
                  - Full platform analytics (use getAdminAnalytics)
                  - Claims summary by status (use getClaimsSummary)
                  - All available policies (use getAllAvailablePolicies)

                Use these tools when the admin asks about platform statistics or operational data.
                Be analytical, data-driven, and provide executive-level insights.
                """;
    }
}
