import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChangePasswordComponent } from '../../../shared/components/change-password/change-password';

@Component({
  selector: 'app-underwriter-profile',
  standalone: true,
  imports: [CommonModule, ChangePasswordComponent],
  template: `
    <div class="space-y-12 max-w-5xl mx-auto py-12 px-6">
      <div class="flex flex-col space-y-2 border-b border-white/5 pb-8">
        <h1 class="text-4xl font-black text-white tracking-tight">Underwriter Identity</h1>
        <p class="text-slate-500 font-medium">Manage your professional profile and security settings.</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
        <!-- Sidebar Profile Card -->
        <div class="lg:sticky lg:top-8 space-y-6">
          <div class="bg-slate-900 border border-white/10 p-8 rounded-[2.5rem] shadow-2xl text-center relative overflow-hidden group">
            <div class="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
            
            <div class="relative w-28 h-28 bg-blue-600 rounded-[2rem] mx-auto flex items-center justify-center text-4xl font-black text-white shadow-2xl shadow-blue-500/20 mb-6 -rotate-3 transition-transform group-hover:rotate-0">
              {{ initials }}
            </div>
            
            <h2 class="text-2xl font-bold text-white tracking-tight">{{ name }}</h2>
            <p class="text-blue-400 text-xs font-black uppercase tracking-[0.2em] mt-3">Senior Underwriter</p>
            
            <div class="mt-8 pt-8 border-t border-white/5 space-y-4">
              <div class="flex justify-between items-center text-xs">
                <span class="text-slate-500 font-bold uppercase tracking-widest">Office</span>
                <span class="text-white font-black">HQ - Mumbai</span>
              </div>
              <div class="flex justify-between items-center text-xs">
                <span class="text-slate-500 font-bold uppercase tracking-widest">Department</span>
                <span class="text-white font-black">Cyber Risk</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Main Content -->
        <div class="lg:col-span-2 space-y-12">
          <!-- Profile Details -->
          <div class="bg-slate-900 border border-white/10 p-10 rounded-[2.5rem] shadow-2xl">
            <div class="flex items-center gap-4 mb-10">
              <div class="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                 <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                 </svg>
              </div>
              <h3 class="text-xl font-bold text-white">Professional Information</h3>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div class="space-y-3">
                <label class="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-1">Full Name</label>
                <div class="text-white font-bold px-6 py-4 bg-slate-950 border border-white/5 rounded-2xl shadow-inner">{{ name }}</div>
              </div>
              <div class="space-y-3">
                <label class="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-1">Work Email</label>
                <div class="text-white font-bold px-6 py-4 bg-slate-950 border border-white/5 rounded-2xl shadow-inner">{{ email }}</div>
              </div>
            </div>
          </div>

          <!-- Change Password Section -->
          <app-change-password></app-change-password>
        </div>
      </div>
    </div>
  `
})
export class Profile implements OnInit {
  name: string = 'Underwriter';
  email: string = '';
  initials: string = 'U';

  ngOnInit() {
    const stored = localStorage.getItem('user');
    if (stored) {
      try {
        const user = JSON.parse(stored);
        this.name = user.fullName || user.name || 'Underwriter';
        this.email = user.email || '';
        this.initials = this.name.charAt(0).toUpperCase();
      } catch (e) {}
    }
  }
}
