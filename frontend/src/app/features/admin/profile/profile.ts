import { Component, OnInit } from '@angular/core';
import { ChangePasswordComponent } from '../../../shared/components/change-password/change-password';

@Component({
    selector: 'app-admin-profile',
    standalone: true,
    imports: [ChangePasswordComponent],
    template: `
    <div class="space-y-12 max-w-5xl mx-auto py-12 px-6">
      <div class="flex flex-col space-y-2 border-b border-white/5 pb-8">
        <h1 class="text-4xl font-black text-white tracking-tight">Identity & Security</h1>
        <p class="text-slate-500 font-medium">Manage your administrative credentials and personal preferences.</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
        <!-- Sidebar Profile Card -->
        <div class="lg:sticky lg:top-8 space-y-6">
          <div class="bg-slate-900 border border-white/10 p-8 rounded-[2.5rem] shadow-2xl text-center relative overflow-hidden group">
            <div class="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
            
            <div class="relative w-28 h-28 bg-indigo-600 rounded-[2rem] mx-auto flex items-center justify-center text-4xl font-black text-white shadow-2xl shadow-indigo-500/20 mb-6 rotate-3">
              {{ initials }}
            </div>
            
            <h2 class="text-2xl font-bold text-white tracking-tight">{{ name }}</h2>
            <p class="text-indigo-400 text-xs font-black uppercase tracking-[0.2em] mt-3">System Administrator</p>
            
            <div class="mt-8 pt-8 border-t border-white/5 space-y-4">
              <div class="flex justify-between items-center text-xs">
                <span class="text-slate-500 font-bold uppercase tracking-widest">Status</span>
                <span class="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full font-black">ACTIVE</span>
              </div>
              <div class="flex justify-between items-center text-xs">
                <span class="text-slate-500 font-bold uppercase tracking-widest">Level</span>
                <span class="text-white font-black">Level 4 Auth</span>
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
              <h3 class="text-xl font-bold text-white">Profile Information</h3>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div class="space-y-3">
                <label class="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-1">Legal Designation</label>
                <div class="text-white font-bold px-6 py-4 bg-slate-950 border border-white/5 rounded-2xl shadow-inner">{{ name }}</div>
              </div>
              <div class="space-y-3">
                <label class="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-1">Network Identity</label>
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
    name: string = 'System Administrator';
    email: string = 'admin@cyberassure.com';
    initials: string = 'SA';

    ngOnInit() {
        const storedEmail = localStorage.getItem('email');
        if (storedEmail) {
            this.email = storedEmail;
            this.name = storedEmail === 'admin@cyberassure.com' ? 'System Administrator' : storedEmail.split('@')[0];
            this.initials = this.email.substring(0, 2).toUpperCase();
        }
    }
}
