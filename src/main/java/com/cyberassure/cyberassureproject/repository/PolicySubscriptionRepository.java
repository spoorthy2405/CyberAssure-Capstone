package com.cyberassure.cyberassureproject.repository;

import com.cyberassure.cyberassureproject.entity.PolicySubscription;
import com.cyberassure.cyberassureproject.entity.User;
import com.cyberassure.cyberassureproject.entity.SubscriptionStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PolicySubscriptionRepository extends JpaRepository<PolicySubscription, Long> {

    List<PolicySubscription> findByCustomerAndStatus(User customer, SubscriptionStatus status);

    List<PolicySubscription> findByCustomer(User customer);
// Used to get ALL subscriptions for a particular customer
    List<PolicySubscription> findByAssignedUnderwriter(User underwriter);

    @org.springframework.data.jpa.repository.Query("SELECT COUNT(s) FROM PolicySubscription s WHERE s.status = :status")
    long countByStatus(@org.springframework.data.repository.query.Param("status") SubscriptionStatus status);

    @org.springframework.data.jpa.repository.Query("SELECT COUNT(s) FROM PolicySubscription s WHERE s.status IN :statuses")
    long countByStatusIn(@org.springframework.data.repository.query.Param("statuses") java.util.List<SubscriptionStatus> statuses);

    @org.springframework.data.jpa.repository.Query("SELECT SUM(s.calculatedPremium) FROM PolicySubscription s WHERE s.status IN :statuses")
    java.math.BigDecimal sumCalculatedPremiumByStatusIn(@org.springframework.data.repository.query.Param("statuses") java.util.Collection<SubscriptionStatus> statuses);

    long countByCreatedAtAfter(java.time.LocalDateTime date);

    long countByRiskScoreIsNotNullAndRiskScoreLessThanEqual(Integer score);
    long countByRiskScoreIsNotNullAndRiskScoreBetween(Integer start, Integer end);
    long countByRiskScoreIsNotNullAndRiskScoreGreaterThan(Integer score);

    java.util.List<PolicySubscription> findByCreatedAtAfter(java.time.LocalDateTime date);
    // Used to show an underwriter only their own assigned cases

    // For round-robin load balancing: count active assignments per underwriter
    long countByAssignedUnderwriterAndStatus(User underwriter, SubscriptionStatus status);
}