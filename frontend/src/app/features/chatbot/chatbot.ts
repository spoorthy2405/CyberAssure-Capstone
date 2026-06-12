import { Component, inject, signal, ElementRef, ViewChild, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatbotService } from './chatbot.service';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed z-[9999] font-sans flex flex-col h-fit pointer-events-none transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
         [class.bottom-4]="position().startsWith('bottom-') && !isOpen()"
         [class.bottom-8]="position().startsWith('bottom-') && isOpen()"
         [class.sm:bottom-8]="position().startsWith('bottom-')"
         [class.top-4]="position().startsWith('top-')"
         [class.sm:top-8]="position().startsWith('top-')"
         [class.right-4]="position().endsWith('-right')"
         [class.sm:right-8]="position().endsWith('-right')"
         [class.left-4]="position().endsWith('-left')"
         [class.sm:left-8]="position().endsWith('-left')"
         [class.items-start]="position().endsWith('-left')"
         [class.items-end]="position().endsWith('-right')">
      
      <!-- Premium AI Label -->
      <div *ngIf="!isOpen()" class="mb-4 px-4 py-2 bg-slate-950/40 border border-white/10 rounded-full backdrop-blur-xl shadow-2xl pointer-events-auto flex items-center gap-3 ring-1 ring-inset ring-white/5 animate-fade-in hidden sm:flex">
        <div class="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_#34d399]"></div>
        <span class="text-[10px] font-bold text-slate-100 uppercase tracking-[0.3em]">Advisory Core Alpha</span>
      </div>

      <!-- Main Toggle with Orbital Glow -->
      <button 
        (click)="toggleChat()"
        class="group relative w-16 h-16 sm:w-20 sm:h-20 bg-slate-950 border border-white/10 rounded-2xl sm:rounded-[2.2rem] shadow-[0_20px_60px_-10px_rgba(0,0,0,0.8)] flex items-center justify-center transition-all duration-500 hover:scale-110 hover:-translate-y-1 hover:border-indigo-500/40 active:scale-95 pointer-events-auto overflow-hidden"
      >
        <div class="absolute inset-0 bg-gradient-to-br from-indigo-600/20 via-transparent to-violet-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
        <div class="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full blur-2xl opacity-0 group-hover:opacity-20 transition-opacity"></div>
        
        <div *ngIf="!isOpen()" class="relative z-10 transition-transform duration-500 group-hover:rotate-12">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8 sm:w-10 sm:h-10 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 8V4H8" /><rect width="16" height="12" x="4" y="8" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" />
          </svg>
        </div>

        <span *ngIf="isOpen()" class="relative z-10 text-xl sm:text-2xl font-light text-slate-300">✕</span>
      </button>

      <!-- Glass Chat Window -->
      <div 
        *ngIf="isOpen()"
        class="absolute w-[calc(100vw-2rem)] sm:w-[400px] h-[60vh] sm:h-[600px] bg-slate-950/80 border border-white/10 rounded-3xl sm:rounded-[2.5rem] shadow-[0_32px_128px_-32px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden backdrop-blur-3xl transition-all duration-500 pointer-events-auto ring-1 ring-white/10"
        [class.bottom-20]="position().startsWith('bottom-')"
        [class.sm:bottom-24]="position().startsWith('bottom-')"
        [class.top-20]="position().startsWith('top-')"
        [class.sm:top-24]="position().startsWith('top-')"
        [class.right-0]="position().endsWith('-right')"
        [class.left-0]="position().endsWith('-left')"
        style="animation: chatReveal 0.6s cubic-bezier(0.19, 1, 0.22, 1);"
      >
        <!-- Refined Header -->
        <div class="shrink-0 px-7 py-6 border-b border-white/5 bg-white/[0.03]">
          <div class="flex justify-between items-center">
            <div class="flex items-center gap-4">
              <div class="relative">
                <div class="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center shadow-inner overflow-hidden">
                   <svg xmlns="http://www.w3.org/2000/svg" class="w-7 h-7 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                     <path d="M12 2v4"/><path d="m16.2 7.8 2.9-2.9"/><path d="M18 12h4"/><path d="m16.2 16.2 2.9 2.9"/><path d="M12 18v4"/><path d="m4.9 19.1 2.9-2.9"/><path d="M2 12h4"/><path d="m4.9 4.9 2.9 2.9"/>
                   </svg>
                </div>
                <div class="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-[2.5px] border-slate-950 rounded-full animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
              </div>
              <div>
                <h3 class="font-bold text-base tracking-tight text-white leading-none">CyberAssure Core</h3>
                <div class="flex items-center gap-2 mt-2">
                  <span class="text-[8px] font-black uppercase tracking-[0.2em] text-indigo-400">
                    {{ getRoleBadgeText() }} Mode
                  </span>
                </div>
              </div>
            </div>
            
            <div class="flex items-center gap-2">
              <button (click)="togglePosition()" class="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-all group" title="Switch Position">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M7 10v4h4"/><path d="M17 14v-4h-4"/><path d="M7 14 3 10l4-4"/><path d="m17 10 4 4-4 4"/>
                </svg>
              </button>
              <button (click)="toggleChat()" class="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M18 6 6 18M6 6l12 12"/>
                </svg>
              </button>
            </div>
          </div>
        </div>

        <!-- Conversation Scroll Box -->
        <div #scrollMe class="flex-1 px-7 py-6 overflow-y-auto space-y-6 custom-scrollbar bg-slate-950/20">
          @if (messages().length === 0) {
            <div class="flex flex-col items-center justify-center h-full text-center space-y-6 px-10 border border-dashed border-white/5 rounded-[2rem] bg-white/[0.01]">
               <div class="w-16 h-16 rounded-[1.5rem] bg-white/5 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8 text-indigo-500 opacity-40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                  </svg>
               </div>
               <div>
                 <h4 class="text-white/80 font-bold text-base">Secure Connection Established</h4>
                 <p class="text-slate-500 text-xs mt-3 leading-relaxed">Our AI models are ready. All data is encrypted and processed via your enterprise instance.</p>
               </div>
            </div>
          }

          @for (msg of messages(); track msg) {
            <div class="flex flex-col animate-bubble-in" [class.items-end]="msg.role === 'user'">
              <div class="relative max-w-[88%] px-6 py-4.5 text-sm leading-relaxed shadow-2xl"
                [class]="msg.role === 'user' 
                  ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-semibold rounded-[1.5rem] rounded-tr-[4px] shadow-indigo-600/20' 
                  : 'bg-slate-900 border border-white/10 text-slate-200 font-medium rounded-[1.5rem] rounded-tl-[4px] shadow-black/40 shadow-inner'">
                <div *ngIf="msg.role === 'assistant' && msg.content.includes('*')" class="whitespace-pre-wrap leading-7">
                  {{ msg.content }}
                </div>
                <div *ngIf="!(msg.role === 'assistant' && msg.content.includes('*'))">
                  {{ msg.content }}
                </div>
              </div>
              <span class="text-[9px] mt-3 font-bold uppercase tracking-[0.2em] text-slate-600 px-3">
                 {{ msg.role === 'user' ? 'Client Request' : 'Assurance Core' }}
              </span>
            </div>
          }
          
          @if (isLoading()) {
            <div class="flex justify-start">
               <div class="bg-indigo-500/5 rounded-2xl px-5 py-4 border border-indigo-500/10 shadow-inner flex items-center gap-4">
                  <div class="flex gap-1.5">
                    <div class="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-duration:0.8s]"></div>
                    <div class="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s] [animation-duration:0.8s]"></div>
                    <div class="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s] [animation-duration:0.8s]"></div>
                  </div>
                  <span class="text-[9px] text-indigo-400 font-black uppercase tracking-[0.3em] opacity-80">Synthesizing...</span>
               </div>
            </div>
          }
        </div>

        <!-- Floating Smart Input Area -->
        <div class="px-8 pb-10 pt-4 bg-gradient-to-b from-transparent to-slate-950/40 border-t border-white/5">
          <form (ngSubmit)="sendMessage()" class="relative flex items-center">
            <div class="relative w-full group">
              <input 
                type="text" 
                [(ngModel)]="userInput" 
                name="userInput"
                [placeholder]="getPlaceholderText()" 
                class="w-full bg-slate-900/50 border border-white/10 rounded-[1.8rem] pl-7 pr-16 py-5.5 outline-none focus:border-indigo-500/50 focus:bg-slate-900 focus:ring-8 focus:ring-indigo-500/5 transition-all text-white text-[15px] font-medium placeholder:text-slate-600 shadow-2xl"
                [disabled]="isLoading()"
                autocomplete="off"
              >
              <button 
                type="submit" 
                [disabled]="!userInput.trim() || isLoading()"
                class="absolute right-2 top-1.5 bottom-1.5 px-6 rounded-[1.4rem] bg-indigo-600 text-white hover:bg-indigo-500 hover:scale-[1.02] active:scale-95 disabled:opacity-0 disabled:pointer-events-none transition-all duration-300 shadow-xl shadow-indigo-500/20 flex items-center justify-center"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m5 12 7-7 7 7M12 19V5"/>
                </svg>
              </button>
            </div>
          </form>
          <div class="mt-6 flex items-center justify-center gap-2">
            <div class="w-1 h-1 bg-white/10 rounded-full"></div>
            <p class="text-[8px] text-slate-600 uppercase font-bold tracking-[0.3em]">Encrypted Enterprise Support Level 1</p>
            <div class="w-1 h-1 bg-white/10 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    @keyframes chatReveal {
      from { opacity: 0; transform: translateY(40px) scale(0.92); filter: blur(10px); }
      to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
    }
    @keyframes bubble-in {
      from { opacity: 0; transform: translateY(12px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .animate-bubble-in { animation: bubble-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) backwards; }
    
    .custom-scrollbar::-webkit-scrollbar {
      width: 5px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
      background: transparent;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.05);
      border-radius: 100px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
      background: rgba(79, 70, 229, 0.3);
    }
  `]
})
export class Chatbot {
  chatbotService = inject(ChatbotService);
  
  isOpen = signal(false);
  isLoading = signal(false);
  messages = signal<Message[]>([]);
  userInput = '';
  position = signal<'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'>('bottom-right');

  @ViewChild('scrollMe') private myScrollContainer!: ElementRef;

  private currentUserEmail: string | null = null;

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  toggleChat() {
    const email = localStorage.getItem('email');
    
    // Reset messages if user changed or session cleared
    if (this.currentUserEmail !== email) {
      this.messages.set([]);
      this.currentUserEmail = email;
    }

    this.isOpen.update(v => !v);
    
    if (this.isOpen() && this.messages().length === 0) {
      this.messages.set([{ role: 'assistant', content: this.getWelcomeMessage() }]);
    }
  }

  getRoleBadgeText(): string {
    const role = localStorage.getItem('role');
    if (role === 'ROLE_CUSTOMER') return 'Customer';
    if (role === 'ROLE_CLAIMS_OFFICER') return 'Claims Officer';
    if (role === 'ROLE_UNDERWRITER') return 'Underwriter';
    if (role === 'ROLE_ADMIN') return 'Admin';
    return 'Security Active';
  }

  getWelcomeMessage(): string {
    const role = localStorage.getItem('role');
    if (role === 'ROLE_CLAIMS_OFFICER') {
      return "Welcome, Officer. I'm ready to help you analyze claims, check customer histories, and identify potential fraud patterns. How can I assist with your queue today?";
    }
    if (role === 'ROLE_UNDERWRITER') {
      return "Greetings. I've analyzed your assigned policy applications. Ask me to summarize a risk profile or suggest premium adjustments based on customer security data.";
    }
    if (role === 'ROLE_ADMIN') {
      return "System access granted. I can provide platform-wide analytics, revenue summaries, and risk portfolio breakdowns. What data do you need?";
    }
    return "Welcome to CyberAssure Support. I am your specialized advisory assistant. I can provide detailed analysis of your insurance policy, risk assessments, and guidance on claim procedures. How may I be of service today?";
  }

  getPlaceholderText(): string {
    const role = localStorage.getItem('role');
    if (role === 'ROLE_CLAIMS_OFFICER') return "Query claim history or customer data...";
    if (role === 'ROLE_UNDERWRITER') return "Analyze app risk or premium suggest...";
    if (role === 'ROLE_ADMIN') return "Query platform analytics or stats...";
    return "Submit query to Advisory Core...";
  }

  togglePosition() {
    const sequence: ('bottom-right' | 'bottom-left' | 'top-right' | 'top-left')[] = 
      ['bottom-right', 'bottom-left', 'top-left', 'top-right'];
    const currentIdx = sequence.indexOf(this.position());
    const nextIdx = (currentIdx + 1) % sequence.length;
    this.position.set(sequence[nextIdx]);
  }

  sendMessage() {
    const text = this.userInput.trim();
    if (!text) return;

    this.messages.update(m => [...m, { role: 'user', content: text }]);
    this.userInput = '';
    this.isLoading.set(true);
    
    this.scrollToBottom();

    this.chatbotService.ask(text).subscribe({
      next: (res) => {
        this.messages.update(m => [...m, { role: 'assistant', content: res.reply }]);
        this.isLoading.set(false);
        this.scrollToBottom();
      },
      error: (err) => {
        console.error(err);
        this.messages.update(m => [...m, { role: 'assistant', content: 'Oops! I encountered an error connecting to Vertex AI. Please try again later.' }]);
        this.isLoading.set(false);
      }
    });
  }

  private scrollToBottom(): void {
    try {
      if (this.myScrollContainer) {
        this.myScrollContainer.nativeElement.scrollTop = this.myScrollContainer.nativeElement.scrollHeight;
      }
    } catch(err) { }
  }
}
