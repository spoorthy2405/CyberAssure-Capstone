package com.cyberassure.cyberassureproject.entity;

import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonFormat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "policy_subscriptions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PolicySubscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "policy_id", nullable = false)
    private CyberPolicy policy;

    @ManyToOne
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne
    @JoinColumn(name = "risk_assessment_id", nullable = false)
    private RiskAssessment riskAssessment;
    private BigDecimal calculatedPremium;
    @Enumerated(EnumType.STRING)
    private SubscriptionStatus status;
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate startDate;
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate endDate;
    @Builder.Default
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt = LocalDateTime.now();
    @ManyToOne
    @JoinColumn(name = "approved_by")
    private User approvedBy;

    @ManyToOne
    @JoinColumn(name = "assigned_underwriter_id")
    private User assignedUnderwriter;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime approvedAt;
    @Column(length = 2000)
    private String rejectionReason;

    // Underwriter calculated fields
    private Integer riskScore;
    private BigDecimal coverageAmount;
    private Integer tenureMonths;
    @Column(length = 2000)
    private String underwriterNotes;

    // Advanced Policy Terms
    private BigDecimal policyLimit;
    private BigDecimal deductible;
    @Column(length = 2000)
    private String exclusions;

    @Column(columnDefinition = "TEXT")
    private String aiDocSummaries;
}