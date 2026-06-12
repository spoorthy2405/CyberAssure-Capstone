import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  options = signal<ConfirmOptions | null>(null);
  private subject = new Subject<boolean>();

  confirm(options: ConfirmOptions) {
    this.options.set(options);
    this.subject = new Subject<boolean>();
    return this.subject.asObservable();
  }

  respond(result: boolean) {
    this.subject.next(result);
    this.subject.complete();
    this.options.set(null);
  }
}
