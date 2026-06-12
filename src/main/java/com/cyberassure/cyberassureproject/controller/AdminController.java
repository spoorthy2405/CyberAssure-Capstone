package com.cyberassure.cyberassureproject.controller;

import com.cyberassure.cyberassureproject.dto.CreateStaffRequest;
import com.cyberassure.cyberassureproject.dto.*;
import com.cyberassure.cyberassureproject.entity.*;
import com.cyberassure.cyberassureproject.entity.Claim;
import com.cyberassure.cyberassureproject.repository.*;
import com.cyberassure.cyberassureproject.service.AdminService;
import com.cyberassure.cyberassureproject.entity.ClaimStatus;
import com.cyberassure.cyberassureproject.dto.CyberPolicyRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;
    private final UserRepository userRepository;
    private final PolicySubscriptionRepository subscriptionRepository;
    private final RiskAssessmentRepository riskRepository;
    private final ClaimRepository claimRepository;

    // CREATE STAFF
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/create-staff")
    public ResponseEntity<User> createStaff(
            @Valid @RequestBody CreateStaffRequest request) {

        return ResponseEntity.ok(adminService.createStaff(request));
    }

    // USERS
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/users")
    public ResponseEntity<List<User>> getUsers() {
        return ResponseEntity.ok(userRepository.findAll());
    }

    // DASHBOARD
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getDashboardStats() {

        Map<String, Object> stats = new HashMap<>();

        // USER COUNTS
        stats.put("totalCustomers", userRepository.countByRoleRoleName("ROLE_CUSTOMER"));
        stats.put("totalUnderwriters", userRepository.countByRoleRoleName("ROLE_UNDERWRITER"));
        stats.put("totalClaimsOfficers", userRepository.countByRoleRoleName("ROLE_CLAIMS_OFFICER"));

        // POLICY & RISK
        stats.put("totalPolicies", subscriptionRepository.count());
        stats.put("approvedPolicies", subscriptionRepository.countByStatus(SubscriptionStatus.APPROVED) + subscriptionRepository.countByStatus(SubscriptionStatus.ACTIVE));
        stats.put("riskAssessments", riskRepository.count());

        // CLAIM STATS
        stats.put("totalClaims", claimRepository.count());
        stats.put("activeClaims", claimRepository.countByStatus(ClaimStatus.PENDING) + claimRepository.countByStatus(ClaimStatus.UNDER_INVESTIGATION));
        stats.put("approvedClaims", claimRepository.countByStatus(ClaimStatus.APPROVED) + claimRepository.countByStatus(ClaimStatus.SETTLED));
        stats.put("rejectedClaims", claimRepository.countByStatus(ClaimStatus.REJECTED));

        return ResponseEntity.ok(stats);
    }

    // CUSTOMERS
    @GetMapping("/customers")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<User>> getCustomers() {
        return ResponseEntity.ok(adminService.getCustomers());
    }

    // STAFF
    @GetMapping("/staff")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<User>> getStaff() {
        return ResponseEntity.ok(adminService.getStaff());
    }

    @PutMapping("/staff/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<User> updateStaff(@PathVariable Long id, @RequestBody UpdateStaffRequest request) {
        return ResponseEntity.ok(adminService.updateStaff(id, request));
    }

    @PutMapping("/staff/{id}/deactivate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deactivateStaff(@PathVariable Long id) {
        adminService.deactivateStaff(id);
        return ResponseEntity.noContent().build();
    }

    // UNDERWRITERS
    @GetMapping("/underwriters")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<User>> getUnderwriters() {
        return ResponseEntity.ok(adminService.getUnderwriters());
    }

    // CLAIMS OFFICERS
    @GetMapping("/claims-officers")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<User>> getClaimsOfficers() {
        return ResponseEntity.ok(adminService.getClaimsOfficers());
    }

    // POLICIES
    @GetMapping("/policies")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<?>> getPolicies() {
        return ResponseEntity.ok(subscriptionRepository.findAll());
    }

    // CLAIMS
    @GetMapping("/claims")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Claim>> getClaims() {
        return ResponseEntity.ok(claimRepository.findAll().stream()
                .sorted(java.util.Comparator.comparing(Claim::getFiledAt, java.util.Comparator.nullsLast(java.util.Comparator.reverseOrder())))
                .collect(java.util.stream.Collectors.toList()));
    }

    // ANALYTICS
    @GetMapping("/analytics")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getAnalytics() {

        Map<String, Object> analytics = new HashMap<>();

        // 1. Total Revenue
        java.math.BigDecimal totalRevenue = subscriptionRepository.sumCalculatedPremiumByStatusIn(java.util.List.of(SubscriptionStatus.ACTIVE, SubscriptionStatus.APPROVED));
        if (totalRevenue == null) totalRevenue = java.math.BigDecimal.ZERO;
        analytics.put("totalRevenue", totalRevenue);

        // 2. Claims Payout
        java.math.BigDecimal claimsPayout = claimRepository.sumSettlementAmountByStatus(ClaimStatus.SETTLED);
        if (claimsPayout == null) claimsPayout = java.math.BigDecimal.ZERO;
        analytics.put("claimsPayout", claimsPayout);

        // 3. New Policies (last 30 days)
        long newPolicies = subscriptionRepository.countByCreatedAtAfter(java.time.LocalDateTime.now().minusDays(30));
        analytics.put("newPolicies", newPolicies);

        // 4. Resolution Time
        double resolutionTime = claimRepository.findByStatusIn(java.util.List.of(ClaimStatus.SETTLED, ClaimStatus.APPROVED)).stream()
                .filter(c -> c.getFiledAt() != null && c.getReviewedAt() != null)
                .mapToLong(c -> java.time.Duration.between(c.getFiledAt(), c.getReviewedAt()).toDays())
                .average()
                .orElse(0.0);
        analytics.put("resolutionTime", Math.round(resolutionTime * 10.0) / 10.0);

        // 5. Trend Data (Policies vs Claims last 7 months)
        java.util.List<Integer> policiesTrend = new java.util.ArrayList<>(java.util.Collections.nCopies(7, 0));
        java.util.List<Integer> claimsTrend = new java.util.ArrayList<>(java.util.Collections.nCopies(7, 0));
        
        java.time.LocalDateTime sevenMonthsAgo = java.time.LocalDateTime.now().minusMonths(7);
        subscriptionRepository.findByCreatedAtAfter(sevenMonthsAgo).stream()
                .filter(s -> s.getCreatedAt() != null)
                .forEach(s -> {
                    int diff = (int) java.time.temporal.ChronoUnit.MONTHS.between(s.getCreatedAt(), java.time.LocalDateTime.now());
                    if (diff >= 0 && diff < 7) policiesTrend.set(6 - diff, policiesTrend.get(6 - diff) + 1);
                });
        claimRepository.findByFiledAtAfter(sevenMonthsAgo).stream()
                .filter(c -> c.getFiledAt() != null)
                .forEach(c -> {
                    int diff = (int) java.time.temporal.ChronoUnit.MONTHS.between(c.getFiledAt(), java.time.LocalDateTime.now());
                    if (diff >= 0 && diff < 7) claimsTrend.set(6 - diff, claimsTrend.get(6 - diff) + 1);
                });
                
        analytics.put("policiesTrend", policiesTrend);
        analytics.put("claimsTrend", claimsTrend);
        
        // 6. Risk Distribution
        long lowRisk = subscriptionRepository.countByRiskScoreIsNotNullAndRiskScoreLessThanEqual(40);
        long medRisk = subscriptionRepository.countByRiskScoreIsNotNullAndRiskScoreBetween(41, 70);
        long highRisk = subscriptionRepository.countByRiskScoreIsNotNullAndRiskScoreGreaterThan(70);
        long totalRisk = lowRisk + medRisk + highRisk;
        totalRisk = totalRisk == 0 ? 1 : totalRisk; // prevent div by zero
        
        analytics.put("riskLowPct", (lowRisk * 100) / totalRisk);
        analytics.put("riskMedPct", (medRisk * 100) / totalRisk);
        analytics.put("riskHighPct", (highRisk * 100) / totalRisk);
        analytics.put("totalRiskProfiles", lowRisk + medRisk + highRisk);

        // 7. Underwriting Performance
        java.util.List<Map<String, Object>> performanceList = new java.util.ArrayList<>();
        for (CyberPolicy p : adminService.getAllCyberPolicies()) {
            long total = subscriptionRepository.findAll().stream().filter(s -> s.getPolicy().getId().equals(p.getId())).count();
            long approved = subscriptionRepository.findAll().stream().filter(s -> s.getPolicy().getId().equals(p.getId()) && (s.getStatus() == SubscriptionStatus.APPROVED || s.getStatus() == SubscriptionStatus.ACTIVE)).count();
            if (total > 0) {
                Map<String, Object> perf = new HashMap<>();
                perf.put("name", p.getPolicyName());
                perf.put("rate", (approved * 100) / total);
                performanceList.add(perf);
            }
        }
        analytics.put("underwritingPerformance", performanceList);

        return ResponseEntity.ok(analytics);
    }

    // RISK MONITORING API
    @GetMapping("/risk-monitoring")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getRiskMonitoring() {

        Map<String, Object> risk = new HashMap<>();

        risk.put("highRiskEntities", riskRepository.count());
        risk.put("averageRiskScore", 38);
        risk.put("totalClaims", claimRepository.count());
        risk.put("totalPolicies", subscriptionRepository.count());

        return ResponseEntity.ok(risk);
    }

    // CYBER POLICIES (CATALOG)
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/cyber-policies")
    public ResponseEntity<List<CyberPolicy>> getAllCyberPolicies() {
        return ResponseEntity.ok(adminService.getAllCyberPolicies());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/cyber-policies")
    public ResponseEntity<CyberPolicy> createCyberPolicy(@RequestBody CyberPolicyRequest request) {
        return ResponseEntity.ok(adminService.createCyberPolicy(request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/cyber-policies/{id}")
    public ResponseEntity<CyberPolicy> updateCyberPolicy(@PathVariable Long id,
            @RequestBody CyberPolicyRequest request) {
        return ResponseEntity.ok(adminService.updateCyberPolicy(id, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/cyber-policies/{id}")
    public ResponseEntity<Void> deleteCyberPolicy(@PathVariable Long id) {
        adminService.deleteCyberPolicy(id);
        return ResponseEntity.noContent().build();
    }

    // ASSIGN UNDERWRITER
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/subscriptions/{id}/assign")
    public ResponseEntity<Map<String, String>> assignUnderwriter(@PathVariable Long id,
            @RequestBody Map<String, Object> payload) {
        Object underwriterIdObj = payload.get("underwriterId");
        if (underwriterIdObj == null) {
            throw new IllegalArgumentException("underwriterId is required");
        }
        Long underwriterId = Long.valueOf(underwriterIdObj.toString());
        adminService.assignUnderwriter(id, underwriterId);
        return ResponseEntity.ok(Map.of("message", "Success"));
    }

    // ASSIGN CLAIMS OFFICER
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/claims/{id}/assign")
    public ResponseEntity<Map<String, String>> assignClaimsOfficer(@PathVariable Long id,
            @RequestBody Map<String, Object> payload) {
        Object officerIdObj = payload.get("officerId");
        if (officerIdObj == null) {
            throw new IllegalArgumentException("officerId is required");
        }
        Long officerId = Long.valueOf(officerIdObj.toString());
        adminService.assignClaimsOfficer(id, officerId);
        return ResponseEntity.ok(Map.of("message", "Success"));
    }
}
