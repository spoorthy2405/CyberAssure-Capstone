package com.cyberassure.cyberassureproject.service;

import com.cyberassure.cyberassureproject.dto.PolicyResponse;
import com.cyberassure.cyberassureproject.repository.ClaimRepository;
import com.cyberassure.cyberassureproject.repository.PolicySubscriptionRepository;
import com.cyberassure.cyberassureproject.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.ChatClient.CallResponseSpec;
import org.springframework.ai.chat.client.ChatClient.ChatClientRequestSpec;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.memory.ChatMemory;

import java.math.BigDecimal;
import java.util.List;
import java.util.function.Consumer;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ChatbotServiceTest {

    @Mock
    private CyberPolicyService cyberPolicyService;

    @Mock
    private ChatMemory chatMemory;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ClaimRepository claimRepository;

    @Mock
    private PolicySubscriptionRepository subscriptionRepository;

    @Mock
    private ChatClient chatClient;

    @Mock
    private ChatClientRequestSpec requestSpec;

    @Mock
    private CallResponseSpec responseSpec;

    @Mock
    private ChatResponse chatResponse;

    @Mock
    private Generation generation;

    private ChatClient.Builder chatClientBuilder;

    private ChatbotService chatbotService;

    @BeforeEach
    void setUp() {
        chatClientBuilder = mock(ChatClient.Builder.class);
        when(chatClientBuilder.build()).thenReturn(chatClient);
        chatbotService = new ChatbotService(chatClientBuilder, cyberPolicyService, chatMemory,
                userRepository, claimRepository, subscriptionRepository);
    }

    @Test
    void askQuestion_ReturnsExpectedResponse() {
        // Arrange
        String userMessage = "I run a hospital, what cyber policy do you recommend?";
        String mockAiResponse = "I recommend the Healthcare Cyber Protection policy.";

        PolicyResponse policyResponse = PolicyResponse.builder()
                .id(1L)
                .policyName("Healthcare Cyber Protection")
                .coverageLimit(BigDecimal.valueOf(100000))
                .basePremium(BigDecimal.valueOf(1000))
                .durationMonths(12)
                .sector("Healthcare")
                .description("Policy for hospitals")
                .benefits(List.of("Ransomware", "Data Breach"))
                .applicableTo(List.of("Healthcare"))
                .isActive(true)
                .build();

        when(cyberPolicyService.getAllPolicies()).thenReturn(List.of(policyResponse));
        
        // Refactor to avoid unchecked casts and improve readability
        ChatClient.ChatClientRequestSpec mockPrompt = mock(ChatClient.ChatClientRequestSpec.class);
        when(chatClient.prompt()).thenReturn(mockPrompt);
        when(mockPrompt.advisors(any(org.springframework.ai.chat.client.advisor.api.Advisor[].class))).thenReturn(mockPrompt);
        @SuppressWarnings("unchecked")
        Consumer<ChatClient.AdvisorSpec> advisorSpecConsumer = any(Consumer.class);
        when(mockPrompt.advisors(advisorSpecConsumer)).thenReturn(mockPrompt);
        when(mockPrompt.system(anyString())).thenReturn(mockPrompt);
        when(mockPrompt.user(anyString())).thenReturn(mockPrompt);
        when(mockPrompt.call()).thenReturn(responseSpec);
        when(responseSpec.content()).thenReturn(mockAiResponse);

        // Act
        String response = chatbotService.askQuestion(userMessage, "test-session", null, null);

        // Assert
        assertEquals(mockAiResponse, response);
        verify(cyberPolicyService, times(1)).getAllPolicies();
    }
}
