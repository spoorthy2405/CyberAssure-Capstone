package com.cyberassure.cyberassureproject.config;

import com.cyberassure.cyberassureproject.entity.*;
import com.cyberassure.cyberassureproject.repository.*;
import com.cyberassure.cyberassureproject.service.CyberPolicyService;
import com.cyberassure.cyberassureproject.dto.PolicyResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Description;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * UPGRADED: Function Calling (Tool) definitions for the AI Chatbot.
 *
 * Each @Bean here is a Java Function<Input, Output> that the LLM can dynamically
 * invoke based on what the user asks. This replaces the old "prompt injection"
 * pattern where the entire database was dumped into every system prompt,
 * drastically reducing token usage, latency, and security risks.
 *
 * The LLM decides which tools to call and with what arguments based on the
 * user's natural language question.
 */
@Configuration
public class ChatbotToolsConfig {

    private final UserRepository userRepository;
    private final ClaimRepository claimRepository;
    private final PolicySubscriptionRepository subscriptionRepository;
    private final CyberPolicyService cyberPolicyService;

    public ChatbotToolsConfig(
            UserRepository userRepository,
            ClaimRepository claimRepository,
            PolicySubscriptionRepository subscriptionRepository,
            CyberPolicyService cyberPolicyService) {
        this.userRepository = userRepository;
        this.claimRepository = claimRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.cyberPolicyService = cyberPolicyService;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CUSTOMER TOOLS
    // ─────────────────────────────────────────────────────────────────────────

    /** Input/Output record types for the tool functions */
    public record EmailRequest(String email) {}
    public record TextResponse(String result) {}
    public record EmptyRequest(String query) {}

    @Bean
    @Description("Get a customer's profile information including name, company, and industry.")
    public Function<EmailRequest, TextResponse> getCustomerProfile() {
        return request -> {
            Optional<User> userOpt = userRepository.findByEmail(request.email());
            if (userOpt.isEmpty()) return new TextResponse("Customer with email " + request.email() + " not found.");

            User u = userOpt.get();
            String result = String.format(
                    "Customer Profile:\nName: %s\nEmail: %s\nCompany: %s\nIndustry: %s\nSize: %s\nRevenue: %s",
                    u.getFullName(), u.getEmail(),
                    nvl(u.getCompanyName()), nvl(u.getIndustry()),
                    nvl(u.getCompanySize()), nvl(u.getAnnualRevenue()));
            return new TextResponse(result);
        };
    }

    @Bean
    @Description("Get a customer's active policy subscriptions including coverage amount, premium, risk score, and dates.")
    public Function<EmailRequest, TextResponse> getCustomerPolicies() {
        return request -> {
            Optional<User> userOpt = userRepository.findByEmail(request.email());
            if (userOpt.isEmpty()) return new TextResponse("Customer not found.");

            List<PolicySubscription> subs = subscriptionRepository.findByCustomer(userOpt.get());
            if (subs.isEmpty()) return new TextResponse("No policy subscriptions found for " + request.email());

            String lines = subs.stream().map(s -> String.format(
                    "  - Subscription #%d | Policy: %s | Status: %s | Coverage: ₹%s | Premium: ₹%s | Risk Score: %s | Start: %s | End: %s",
                    s.getId(),
                    s.getPolicy() != null ? s.getPolicy().getPolicyName() : "N/A",
                    s.getStatus(), nvl(s.getCoverageAmount()), nvl(s.getCalculatedPremium()),
                    nvl(s.getRiskScore()), nvl(s.getStartDate()), nvl(s.getEndDate())))
                    .collect(Collectors.joining("\n"));

            return new TextResponse("Policy Subscriptions for " + request.email() + ":\n" + lines);
        };
    }

    @Bean
    @Description("Get the recent claims (last 12 months) filed by a customer including status and amount.")
    public Function<EmailRequest, TextResponse> getCustomerClaims() {
        return request -> {
            LocalDateTime oneYearAgo = LocalDateTime.now().minusYears(1);
            List<Claim> claims = claimRepository.findByCustomerEmailAndFiledAtAfter(request.email(), oneYearAgo);
            if (claims.isEmpty()) return new TextResponse("No claims filed in the last 12 months for " + request.email());

            String lines = claims.stream().map(c -> String.format(
                    "  - Claim #%d | Amount: ₹%s | Status: %s | Filed: %s",
                    c.getId(), nvl(c.getClaimAmount()), c.getStatus(), nvl(c.getFiledAt())))
                    .collect(Collectors.joining("\n"));

            return new TextResponse("Recent Claims for " + request.email() + ":\n" + lines);
        };
    }

    @Bean
    @Description("Get all available cyber insurance policies with their name, sector, description, and benefits.")
    public Function<EmptyRequest, TextResponse> getAllAvailablePolicies() {
        return request -> {
            List<PolicyResponse> policies = cyberPolicyService.getAllPolicies();
            if (policies.isEmpty()) return new TextResponse("No policies are currently available.");

            String lines = policies.stream().map(p -> String.format(
                    "  - %s (Sector: %s) | Base Premium: ₹%s | Max Coverage: ₹%s\n    Description: %s\n    Benefits: %s",
                    p.getPolicyName(), p.getSector(),
                    nvl(p.getBasePremium()), nvl(p.getCoverageLimit()),
                    p.getDescription(), p.getBenefits()))
                    .collect(Collectors.joining("\n"));

            return new TextResponse("Available Cyber Insurance Policies:\n" + lines);
        };
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CLAIMS OFFICER TOOLS
    // ─────────────────────────────────────────────────────────────────────────

    @Bean
    @Description("Get all claims currently assigned to a specific claims officer, ordered by most recent first.")
    public Function<EmailRequest, TextResponse> getAssignedClaims() {
        return request -> {
            Optional<User> officerOpt = userRepository.findByEmail(request.email());
            if (officerOpt.isEmpty()) return new TextResponse("Officer not found.");

            List<Claim> claims = claimRepository.findByAssignedOfficerOrderByFiledAtDesc(officerOpt.get());
            if (claims.isEmpty()) return new TextResponse("No claims currently assigned to " + officerOpt.get().getFullName());

            String lines = claims.stream().map(c -> String.format(
                    "  - Claim #%d | Customer: %s (%s) | Amount: ₹%s | Status: %s | Filed: %s | Police Report: %s",
                    c.getId(),
                    c.getCustomer() != null ? c.getCustomer().getFullName() : "Unknown",
                    c.getCustomer() != null ? c.getCustomer().getEmail() : "Unknown",
                    nvl(c.getClaimAmount()), c.getStatus(), nvl(c.getFiledAt()),
                    Boolean.TRUE.equals(c.getPoliceReportFiled()) ? "Yes" : "No"))
                    .collect(Collectors.joining("\n"));

            return new TextResponse("Claims assigned to " + officerOpt.get().getFullName() + " (" + claims.size() + " total):\n" + lines);
        };
    }

    @Bean
    @Description("Get a system-wide summary of all claims by status (pending, under investigation, approved, settled, rejected).")
    public Function<EmptyRequest, TextResponse> getClaimsSummary() {
        return request -> {
            long pending   = claimRepository.countByStatus(ClaimStatus.PENDING);
            long underInv  = claimRepository.countByStatus(ClaimStatus.UNDER_INVESTIGATION);
            long approved  = claimRepository.countByStatus(ClaimStatus.APPROVED);
            long settled   = claimRepository.countByStatus(ClaimStatus.SETTLED);
            long rejected  = claimRepository.countByStatus(ClaimStatus.REJECTED);
            BigDecimal totalPaid = claimRepository.sumSettlementAmountByStatus(ClaimStatus.SETTLED);

            String result = String.format(
                    "Platform Claims Summary:\n" +
                    "  - Pending:             %d\n" +
                    "  - Under Investigation: %d\n" +
                    "  - Approved:            %d\n" +
                    "  - Settled:             %d\n" +
                    "  - Rejected:            %d\n" +
                    "  - Total Settled Amount: ₹%s",
                    pending, underInv, approved, settled, rejected,
                    totalPaid != null ? totalPaid : BigDecimal.ZERO);

            return new TextResponse(result);
        };
    }

    @Bean
    @Description("Get all claims filed by a specific customer email in the last 12 months — useful for spotting repeat claimants or fraud patterns.")
    public Function<EmailRequest, TextResponse> getClaimHistoryForCustomer() {
        return request -> {
            LocalDateTime oneYearAgo = LocalDateTime.now().minusYears(1);
            List<Claim> claims = claimRepository.findByCustomerEmailAndFiledAtAfter(request.email(), oneYearAgo);
            if (claims.isEmpty()) return new TextResponse("No claims in the last 12 months for " + request.email());

            long totalCount = claims.size();
            String lines = claims.stream().map(c -> String.format(
                    "  - Claim #%d | Amount: ₹%s | Status: %s | Filed: %s",
                    c.getId(), nvl(c.getClaimAmount()), c.getStatus(), nvl(c.getFiledAt())))
                    .collect(Collectors.joining("\n"));

            return new TextResponse(String.format("Claim history for %s (%d claims in last 12 months):\n%s",
                    request.email(), totalCount, lines));
        };
    }

    // ─────────────────────────────────────────────────────────────────────────
    // UNDERWRITER TOOLS
    // ─────────────────────────────────────────────────────────────────────────

    @Bean
    @Description("Get all policy applications assigned to a specific underwriter including customer details and risk scores.")
    public Function<EmailRequest, TextResponse> getAssignedApplications() {
        return request -> {
            Optional<User> uwOpt = userRepository.findByEmail(request.email());
            if (uwOpt.isEmpty()) return new TextResponse("Underwriter not found.");

            List<PolicySubscription> subs = subscriptionRepository.findByAssignedUnderwriter(uwOpt.get());
            if (subs.isEmpty()) return new TextResponse("No applications currently assigned to " + uwOpt.get().getFullName());

            String lines = subs.stream().map(s -> {
                String riskLevel = s.getRiskScore() == null ? "Not assessed"
                        : s.getRiskScore() <= 40 ? "LOW"
                        : s.getRiskScore() <= 70 ? "MEDIUM" : "HIGH";
                RiskAssessment risk = s.getRiskAssessment();
                String riskDetails = risk == null ? "" : String.format(
                        "\n    Security: Firewall=%s, MFA=%s, Encryption=%s, Backup=%s, ISO27001=%s, PriorIncidents=%s",
                        yn(risk.getFirewallEnabled()), yn(risk.getMfaEnabled()),
                        yn(risk.getEncryptionEnabled()), yn(risk.getBackupAvailable()),
                        yn(risk.getIso27001Certified()), nvl(risk.getPreviousIncidentCount()));

                return String.format(
                        "  - Sub #%d | Customer: %s | Company: %s | Industry: %s | Policy: %s | Status: %s | Risk: %s (%s)%s",
                        s.getId(),
                        s.getCustomer() != null ? s.getCustomer().getFullName() : "Unknown",
                        s.getCustomer() != null ? nvl(s.getCustomer().getCompanyName()) : "Unknown",
                        s.getCustomer() != null ? nvl(s.getCustomer().getIndustry()) : "Unknown",
                        s.getPolicy() != null ? s.getPolicy().getPolicyName() : "N/A",
                        s.getStatus(), nvl(s.getRiskScore()), riskLevel, riskDetails);
            }).collect(Collectors.joining("\n"));

            return new TextResponse("Applications assigned to " + uwOpt.get().getFullName() + ":\n" + lines);
        };
    }

    // ─────────────────────────────────────────────────────────────────────────
    // ADMIN TOOLS
    // ─────────────────────────────────────────────────────────────────────────

    @Bean
    @Description("Get platform-wide analytics: total users by role, claims breakdown, subscription stats, premium revenue, and risk portfolio distribution.")
    public Function<EmptyRequest, TextResponse> getAdminAnalytics() {
        return request -> {
            // User stats
            long customers = userRepository.countByRoleRoleName("ROLE_CUSTOMER");
            long officers  = userRepository.countByRoleRoleName("ROLE_CLAIMS_OFFICER");
            long uw        = userRepository.countByRoleRoleName("ROLE_UNDERWRITER");

            // Claims stats
            long pending   = claimRepository.countByStatus(ClaimStatus.PENDING);
            long underInv  = claimRepository.countByStatus(ClaimStatus.UNDER_INVESTIGATION);
            long approved  = claimRepository.countByStatus(ClaimStatus.APPROVED);
            long settled   = claimRepository.countByStatus(ClaimStatus.SETTLED);
            long rejected  = claimRepository.countByStatus(ClaimStatus.REJECTED);
            long total     = claimRepository.count();
            BigDecimal paidOut = claimRepository.sumSettlementAmountByStatus(ClaimStatus.SETTLED);

            // Subscription stats
            long activeSubs  = subscriptionRepository.countByStatus(SubscriptionStatus.ACTIVE);
            long pendingSubs = subscriptionRepository.countByStatus(SubscriptionStatus.PENDING);
            long rejSubs     = subscriptionRepository.countByStatus(SubscriptionStatus.REJECTED);
            BigDecimal revenue = subscriptionRepository.sumCalculatedPremiumByStatusIn(
                    List.of(SubscriptionStatus.ACTIVE, SubscriptionStatus.APPROVED));

            // Risk portfolio
            long lowRisk  = subscriptionRepository.countByRiskScoreIsNotNullAndRiskScoreLessThanEqual(40);
            long medRisk  = subscriptionRepository.countByRiskScoreIsNotNullAndRiskScoreBetween(41, 70);
            long highRisk = subscriptionRepository.countByRiskScoreIsNotNullAndRiskScoreGreaterThan(70);

            String result = String.format(
                    "CyberAssure Platform Analytics:\n\n" +
                    "USERS:\n  Customers: %d | Claims Officers: %d | Underwriters: %d\n\n" +
                    "CLAIMS:\n  Total: %d | Pending: %d | Under Investigation: %d\n  Approved: %d | Settled: %d | Rejected: %d\n  Total Settled Amount: ₹%s\n\n" +
                    "POLICY PORTFOLIO:\n  Active: %d | Pending: %d | Rejected: %d\n  Annual Premium Revenue (Active+Approved): ₹%s\n\n" +
                    "RISK DISTRIBUTION:\n  Low (0-40): %d | Medium (41-70): %d | High (71-100): %d",
                    customers, officers, uw,
                    total, pending, underInv, approved, settled, rejected,
                    paidOut != null ? paidOut : BigDecimal.ZERO,
                    activeSubs, pendingSubs, rejSubs,
                    revenue != null ? revenue : BigDecimal.ZERO,
                    lowRisk, medRisk, highRisk);

            return new TextResponse(result);
        };
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────

    private String nvl(Object o) { return o == null ? "N/A" : String.valueOf(o); }
    private String yn(Boolean b) { return b == null ? "Not specified" : (b ? "YES" : "NO"); }
}
