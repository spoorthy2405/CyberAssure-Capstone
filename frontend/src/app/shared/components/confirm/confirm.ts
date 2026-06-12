import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-confirm',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (confirmService.options(); as opts) {
      <div class="fixed inset-0 z-[11000] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-[fadeIn_0.2s_ease-out]">
        <div class="bg-slate-800 border border-slate-700/60 rounded-2xl w-full max-w-sm shadow-2xl relative overflow-hidden animate-[scaleIn_0.2s_ease-out]">
          <div class="absolute top-0 left-0 w-full h-1" [ngClass]="{
            'bg-red-500': opts.type === 'danger',
            'bg-amber-500': opts.type === 'warning',
            'bg-blue-500': opts.type === 'info' || !opts.type
          }"></div>
          <div class="p-6 text-center">
            
            @if (opts.type === 'danger') {
              <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-500/10 mb-4">
                <svg class="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                </svg>
              </div>
            } @else if (opts.type === 'warning') {
              <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-amber-500/10 mb-4">
                <svg class="h-6 w-6 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            } @else {
              <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-500/10 mb-4">
                <svg class="h-6 w-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            }

            <h3 class="text-lg font-bold text-white mb-2">{{ opts.title }}</h3>
            <p class="text-sm text-slate-400 mb-6">{{ opts.message }}</p>
            
            <div class="flex gap-3 justify-center w-full">
              <button (click)="respond(false)" class="flex-1 bg-slate-700/50 hover:bg-slate-700 text-slate-300 font-semibold py-2.5 px-4 rounded-xl transition-colors">
                {{ opts.cancelText || 'Cancel' }}
              </button>
              <button (click)="respond(true)" class="flex-1 font-semibold py-2.5 px-4 rounded-xl transition-colors text-white shadow-sm" [ngClass]="{
                'bg-red-600 hover:bg-red-500': opts.type === 'danger',
                'bg-amber-600 hover:bg-amber-500': opts.type === 'warning',
                'bg-blue-600 hover:bg-blue-500': opts.type === 'info' || !opts.type
              }">
                {{ opts.confirmText || 'Confirm' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes scaleIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  `]
})
export class ConfirmComponent {
  confirmService = inject(ConfirmService);
  respond(result: boolean) {
    this.confirmService.respond(result);
  }
}
