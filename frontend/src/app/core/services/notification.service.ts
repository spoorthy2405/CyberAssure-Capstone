import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'info' | 'warning';

export interface Notification {
  message: string;
  type: NotificationType;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  notification = signal<Notification | null>(null);
  private timeoutId?: any;

  show(message: string, type: NotificationType = 'info') {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }
    
    this.notification.set({ message, type });
    
    this.timeoutId = setTimeout(() => {
      this.clear();
    }, 4000);
  }

  showSuccess(message: string) {
    this.show(message, 'success');
  }

  showError(message: string) {
    this.show(message, 'error');
  }

  showInfo(message: string) {
    this.show(message, 'info');
  }

  showWarning(message: string) {
    this.show(message, 'warning');
  }

  clear() {
    this.notification.set(null);
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = undefined;
    }
  }
}
