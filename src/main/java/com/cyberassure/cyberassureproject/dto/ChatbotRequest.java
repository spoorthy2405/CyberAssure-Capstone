package com.cyberassure.cyberassureproject.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChatbotRequest {
    private String message;
    private String sessionId;
    /** Email of the currently logged-in user (sent from localStorage on the frontend). */
    private String userEmail;
    /** Role of the currently logged-in user, e.g. ROLE_CUSTOMER, ROLE_CLAIMS_OFFICER, etc. */
    private String userRole;
}
