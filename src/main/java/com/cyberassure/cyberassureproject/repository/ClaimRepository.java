package com.cyberassure.cyberassureproject.repository;

import com.cyberassure.cyberassureproject.entity.Claim;
import com.cyberassure.cyberassureproject.entity.ClaimStatus;
import com.cyberassure.cyberassureproject.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public interface ClaimRepository extends JpaRepository<Claim, Long> {

    @Query("SELECT c FROM Claim c LEFT JOIN FETCH c.incident i LEFT JOIN FETCH i.subscription s LEFT JOIN FETCH s.policy p WHERE c.id = :id")
    java.util.Optional<Claim> findByIdWithFullDetails(@Param("id") Long id);

    List<Claim> findByStatus(ClaimStatus status);

    List<Claim> findByStatusIn(java.util.Collection<ClaimStatus> statuses);

    List<Claim> findByAssignedOfficerOrderByFiledAtDesc(User officer);

    @Query("SELECT c FROM Claim c LEFT JOIN FETCH c.incident i LEFT JOIN FETCH i.subscription s LEFT JOIN FETCH s.policy p WHERE c.customer = :customer ORDER BY c.filedAt DESC")
    List<Claim> findByCustomerOrderByFiledAtDesc(@Param("customer") User customer);

    long countByCustomerAndStatus(User customer, ClaimStatus status);

    long countByCustomerAndStatusIn(User customer, java.util.Collection<ClaimStatus> statuses);

    @Query("SELECT COUNT(c) FROM Claim c WHERE c.status = :status")
    long countByStatus(@Param("status") ClaimStatus status);

    @Query("SELECT COUNT(c) FROM Claim c WHERE c.status IN :statuses")
    long countByStatusIn(@Param("statuses") java.util.List<ClaimStatus> statuses);

    @Query("SELECT COALESCE(SUM(c.settlementAmount), 0) FROM Claim c WHERE c.customer = :customer AND c.status IN :statuses AND c.filedAt >= :from")
    BigDecimal sumSettlementAmountByCustomerAndStatusInSince(@Param("customer") User customer,
            @Param("statuses") java.util.Collection<ClaimStatus> statuses,
            @Param("from") LocalDateTime from);

    @Query("SELECT c FROM Claim c WHERE c.incident.subscription = :subscription AND c.status = :status")
    List<Claim> findByIncidentSubscriptionAndStatus(
            @Param("subscription") com.cyberassure.cyberassureproject.entity.PolicySubscription subscription,
            @Param("status") ClaimStatus status);

    @Query("SELECT COALESCE(SUM(c.settlementAmount), 0) FROM Claim c WHERE c.status = :status")
    BigDecimal sumSettlementAmountByStatus(@Param("status") ClaimStatus status);

    long countByFiledAtAfter(LocalDateTime date);

    java.util.List<Claim> findByFiledAtAfter(LocalDateTime date);

    // ---- Claims-officer chatbot queries ----

    /** All claims for a given customer email filed since a point in time. */
    @Query("SELECT c FROM Claim c WHERE c.customer.email = :email AND c.filedAt >= :from ORDER BY c.filedAt DESC")
    List<Claim> findByCustomerEmailAndFiledAtAfter(@Param("email") String email,
            @Param("from") LocalDateTime from);

    /** Count of claims for a specific customer email since a point in time (any status). */
    @Query("SELECT COUNT(c) FROM Claim c WHERE c.customer.email = :email AND c.filedAt >= :from")
    long countByCustomerEmailAndFiledAtAfter(@Param("email") String email,
            @Param("from") LocalDateTime from);
}