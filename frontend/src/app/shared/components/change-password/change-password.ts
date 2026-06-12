import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="bg-slate-900 border border-white/10 rounded-3xl p-8 shadow-2xl overflow-hidden relative">
      <div class="absolute top-0 right-0 p-8 opacity-5">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-32 h-32" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </div>

      <div class="relative z-10">
        <h3 class="text-2xl font-bold text-white mb-2">Security Credentials</h3>
        <p class="text-slate-400 text-sm mb-8">Update your password to keep your account secure.</p>

        <form [formGroup]="passwordForm" (ngSubmit)="onSubmit()" class="space-y-6">
          <!-- Current Password -->
          <div>
            <label class="block text-xs font-black uppercase tracking-widest text-indigo-400 mb-2 px-1">Current Password</label>
            <input 
              type="password" 
              formControlName="currentPassword"
              placeholder="••••••••"
              class="w-full bg-slate-950 border border-white/5 rounded-2xl px-6 py-4 text-white placeholder:text-slate-700 outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/10 transition-all font-mono"
            >
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <!-- New Password -->
            <div>
              <label class="block text-xs font-black uppercase tracking-widest text-indigo-400 mb-2 px-1">New Password</label>
              <input 
                type="password" 
                formControlName="newPassword"
                placeholder="••••••••"
                class="w-full bg-slate-950 border border-white/5 rounded-2xl px-6 py-4 text-white placeholder:text-slate-700 outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/10 transition-all font-mono"
              >
            </div>

            <!-- Confirm Password -->
            <div>
              <label class="block text-xs font-black uppercase tracking-widest text-indigo-400 mb-2 px-1">Confirm New Password</label>
              <input 
                type="password" 
                formControlName="confirmPassword"
                placeholder="••••••••"
                class="w-full bg-slate-950 border border-white/5 rounded-2xl px-6 py-4 text-white placeholder:text-slate-700 outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/10 transition-all font-mono"
              >
            </div>
          </div>

          <div *ngIf="passwordForm.errors?.['mismatch'] && passwordForm.get('confirmPassword')?.touched" class="text-rose-500 text-xs font-bold px-1 animate-pulse">
            Passwords do not match.
          </div>

          <div class="pt-4 flex items-center justify-between">
            <div class="flex items-center gap-2 text-[10px] text-slate-500 uppercase font-bold tracking-widest bg-white/5 px-3 py-1.5 rounded-full">
              <div class="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
              Session Encrypted
            </div>
            
            <button 
              type="submit" 
              [disabled]="passwordForm.invalid || isLoading()"
              class="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 text-white font-bold py-4 px-10 rounded-2xl transition-all shadow-xl shadow-indigo-900/20 flex items-center gap-3 active:scale-95"
            >
              <span *ngIf="isLoading()" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              {{ isLoading() ? 'Updating...' : 'Update Password' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
  `]
})
export class ChangePasswordComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private notify = inject(NotificationService);

  isLoading = signal(false);

  passwordForm = this.fb.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: this.passwordMatchValidator });

  passwordMatchValidator(g: any) {
    return g.get('newPassword').value === g.get('confirmPassword').value
      ? null : { 'mismatch': true };
  }

  onSubmit() {
    if (this.passwordForm.invalid) return;

    this.isLoading.set(true);
    this.authService.changePassword(this.passwordForm.value as any).subscribe({
      next: () => {
        this.notify.showSuccess('Security protocol updated. You must log in again with your new credentials.');
        setTimeout(() => {
          this.authService.logout();
        }, 2500);
      },
      error: (err) => {
        this.isLoading.set(false);
        const errorMsg = err.error?.message || 'Verification failed. Please check your current password.';
        this.notify.showError(errorMsg);
      }
    });
  }
}
