import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ChatbotRequest {
  message: string;
  sessionId: string;
  userEmail: string | null;
  userRole: string | null;
}

export interface ChatbotResponse {
  reply: string;
}

@Injectable({
  providedIn: 'root'
})
export class ChatbotService {
  private readonly BASE_URL = 'http://localhost:8080/api/chatbot';
  private http = inject(HttpClient);
  private readonly sessionId: string;

  constructor() {
    const existingId = sessionStorage.getItem('chatbot_session_id');
    if (existingId) {
      this.sessionId = existingId;
    } else {
      this.sessionId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      sessionStorage.setItem('chatbot_session_id', this.sessionId);
    }
  }

  ask(message: string): Observable<ChatbotResponse> {
    const userEmail = localStorage.getItem('email');
    const userRole  = localStorage.getItem('role');

    return this.http.post<ChatbotResponse>(`${this.BASE_URL}/ask`, {
      message,
      sessionId: this.sessionId,
      userEmail,
      userRole
    });
  }
}
