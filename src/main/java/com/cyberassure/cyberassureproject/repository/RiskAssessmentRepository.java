package com.cyberassure.cyberassureproject.repository;

import com.cyberassure.cyberassureproject.entity.RiskAssessment;
import com.cyberassure.cyberassureproject.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RiskAssessmentRepository extends JpaRepository<RiskAssessment, Long> {
    // In modern Java, this is a Defensive Programming technique.
    // If a user doesn't exist, it returns an "Empty Box" instead of null.
    // This prevents the dreaded NullPointerException
    Optional<RiskAssessment> findTopByCustomerOrderByCreatedAtDesc(User customer);
}