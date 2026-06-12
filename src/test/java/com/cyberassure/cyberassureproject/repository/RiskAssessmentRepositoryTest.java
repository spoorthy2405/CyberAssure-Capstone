package com.cyberassure.cyberassureproject.repository;

import com.cyberassure.cyberassureproject.entity.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class RiskAssessmentRepositoryTest {

    @Autowired
    RiskAssessmentRepository riskAssessmentRepository;

    @Autowired
    UserRepository userRepository;

    @Autowired
    RoleRepository roleRepository;

    private User testCustomer;

    @BeforeEach
    void setUp() {
        Role role = roleRepository.findByRoleName("ROLE_CUSTOMER")
                .orElseGet(() -> roleRepository.save(
                        Role.builder().roleName("ROLE_CUSTOMER").isActive(true).build()));
        testCustomer = userRepository.save(User.builder().fullName("Risk Cust")
                .email("riskcust@test.com").passwordHash("h").role(role).build());
    }

    @Test
    void findTopByCustomerOrderByCreatedAtDesc_returnsLatest() {
        RiskAssessment olderRecord = riskAssessmentRepository.save(
                RiskAssessment.builder().customer(testCustomer).riskScore(40).build());
        
        // Small delay to ensure timestamp difference
        try { Thread.sleep(100); } catch (InterruptedException e) {}

        RiskAssessment newerRecord = riskAssessmentRepository.save(
                RiskAssessment.builder().customer(testCustomer).riskScore(70).build());
        
        Optional<RiskAssessment> found = riskAssessmentRepository
                .findTopByCustomerOrderByCreatedAtDesc(testCustomer);
        
        assertTrue(found.isPresent());
        assertEquals(70, found.get().getRiskScore(), "Should return the record with the latest timestamp");
        assertEquals(newerRecord.getId(), found.get().getId());
        assertNotEquals(olderRecord.getId(), found.get().getId());
    }

    @Test
    void findTopByCustomerOrderByCreatedAtDesc_returnsEmpty_whenNoAssessment() {
        Optional<RiskAssessment> found = riskAssessmentRepository
                .findTopByCustomerOrderByCreatedAtDesc(testCustomer);
        assertFalse(found.isPresent());
    }
}
