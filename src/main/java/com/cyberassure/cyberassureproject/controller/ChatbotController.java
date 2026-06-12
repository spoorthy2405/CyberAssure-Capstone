package com.cyberassure.cyberassureproject.controller;

import com.cyberassure.cyberassureproject.dto.ChatbotRequest;
import com.cyberassure.cyberassureproject.dto.ChatbotResponse;
import com.cyberassure.cyberassureproject.service.ChatbotService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chatbot")
@RequiredArgsConstructor
@CrossOrigin("*")
public class ChatbotController {

    private final ChatbotService chatbotService;

    @PostMapping("/ask")
    public ResponseEntity<ChatbotResponse> ask(@RequestBody ChatbotRequest request) {
        try {
            String reply = chatbotService.askQuestion(
                    request.getMessage(),
                    request.getSessionId(),
                    request.getUserEmail(),
                    request.getUserRole());
            return ResponseEntity.ok(new ChatbotResponse(reply));
        } catch (Exception e) {
            java.io.StringWriter sw = new java.io.StringWriter();
            e.printStackTrace(new java.io.PrintWriter(sw));
            String errorMessage = "Backend Error: " + e.getMessage() + "\n\nStack Trace:\n" + sw.toString();
            return ResponseEntity.ok(new ChatbotResponse(errorMessage));
        }
    }
}
