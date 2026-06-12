package com.cyberassure.cyberassureproject;

import com.cyberassure.cyberassureproject.service.ChatbotService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class GeminiIntegrationTest {

    @Autowired
    private ChatbotService chatbotService;

    @Test
    void testChatbot() {
        try {
            System.out.println("Starting Gemini API request...");
            String response = chatbotService.askQuestion("give me all policies related to health sector", "integration-test-session", null, null);
            System.out.println("Response: " + response);
        } catch (Exception e) {
            e.printStackTrace();
            throw e;
        }
    }
}
