import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PolicySubscriptionDto } from '../../../shared/models/subscription.dto';

@Injectable({
    providedIn: 'root'
})
export class UnderwriterService {

    private API = "http://localhost:8080/api/v1/subscriptions";
    private http = inject(HttpClient);

    getMyAssignedSubscriptions(): Observable<PolicySubscriptionDto[]> {
        return this.http.get<PolicySubscriptionDto[]>(`${this.API}/assigned-to-me`);
    }

    reviewSubscription(id: number, data: any): Observable<PolicySubscriptionDto> {
        return this.http.put<PolicySubscriptionDto>(`${this.API}/${id}/review`, data);
    }

    downloadProof(url: string): Observable<Blob> {
        return this.http.get(url, { responseType: 'blob' });
    }

    copilotAnalyze(subscriptionId: number): Observable<any> {
        return this.http.get<any>(`${this.API}/${subscriptionId}/copilot-analyze`);
    }

    summarizeDocs(subscriptionId: number): Observable<any[]> {
        return this.http.get<any[]>(`${this.API}/${subscriptionId}/summarize-docs`);
    }
}