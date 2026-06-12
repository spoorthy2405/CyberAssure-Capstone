import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChangePasswordComponent } from '../../../shared/components/change-password/change-password';
import { CustomerService } from '../services/customer.service';

@Component({
  selector: 'app-customer-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, ChangePasswordComponent],
  template: `
    <div class="space-y-8 max-w-6xl mx-auto py-8 px-4 font-sans text-slate-800">
      <div class="flex flex-col space-y-1 pb-4">
        <h1 class="text-3xl font-bold text-slate-900">Edit Profile</h1>
      </div>
      
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <!-- Left Column (2/3 width) -->
        <div class="lg:col-span-2 space-y-6">
          
          <!-- Photo Card -->
          <div class="bg-white border border-slate-200 rounded-2xl p-6 flex items-center gap-6 shadow-sm">
            <div class="relative w-24 h-24 rounded-full overflow-hidden border-2 border-slate-100 flex-shrink-0 bg-red-800 flex items-center justify-center text-3xl font-bold text-white shadow-md">
              @if (avatarUrl) {
                <img [src]="avatarUrl" alt="Avatar" class="w-full h-full object-cover">
              } @else {
                <span class="avatar-initials">{{ getInitials() }}</span>
              }
            </div>
            <div class="space-y-2">
              <div class="flex items-center gap-3">
                <button (click)="fileInput.click()" class="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 shadow-sm transition">
                  Upload new photo
                </button>
                <input #fileInput type="file" (change)="onFileSelected($event)" accept="image/*" class="hidden">
              </div>
              <p class="text-xs text-slate-500">At least 800x800 px recommended. JPG or PNG is allowed.</p>
            </div>
          </div>

          <!-- Personal Info Card -->
          <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div class="flex justify-between items-center mb-6">
              <h3 class="text-lg font-bold text-slate-900">Personal Info</h3>
              @if (!isEditingPersonal) {
                <button (click)="editPersonal()" class="px-4 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 flex items-center gap-1 transition">
                  ✏️ Edit
                </button>
              } @else {
                <div class="flex gap-2">
                  <button (click)="cancelPersonalEdit()" class="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 transition">Cancel</button>
                  <button (click)="savePersonalEdit()" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition shadow-sm">Save</button>
                </div>
              }
            </div>

            @if (!isEditingPersonal) {
              <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <p class="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Full Name</p>
                  <p class="text-sm font-bold text-slate-800">{{ name || 'Not set' }}</p>
                </div>
                <div>
                  <p class="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Email</p>
                  <p class="text-sm font-bold text-slate-800">{{ email || 'Not set' }}</p>
                </div>
                <div>
                  <p class="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Phone</p>
                  <p class="text-sm font-bold text-slate-800">{{ phone || 'Not set' }}</p>
                </div>
              </div>
            } @else {
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="space-y-1">
                  <label class="text-xs text-slate-500 font-semibold">Full Name</label>
                  <input type="text" [(ngModel)]="tempName" class="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white text-slate-800">
                </div>
                <div class="space-y-1">
                  <label class="text-xs text-slate-500 font-semibold">Email</label>
                  <input type="email" [(ngModel)]="tempEmail" class="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white text-slate-800">
                </div>
                <div class="space-y-1">
                  <label class="text-xs text-slate-500 font-semibold">Phone</label>
                  <input type="text" [(ngModel)]="tempPhone" placeholder="e.g. (219) 555-0114" class="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white text-slate-800">
                </div>
              </div>
            }
          </div>

          <!-- Location Card -->
          <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div class="flex justify-between items-center mb-6">
              <h3 class="text-lg font-bold text-slate-900">Location</h3>
              @if (!isEditingLocation) {
                <button (click)="editLocation()" class="px-4 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 flex items-center gap-1 transition">
                  ✏️ Edit
                </button>
              } @else {
                <div class="flex gap-2">
                  <button (click)="isEditingLocation = false" class="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 transition">Cancel</button>
                  <button (click)="saveLocation()" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition shadow-sm">Save</button>
                </div>
              }
            </div>

            @if (!isEditingLocation) {
              <div class="flex items-center gap-2">
                <span class="text-slate-400">📍</span>
                <p class="text-sm font-semibold text-slate-800">{{ location || 'Not set' }}</p>
              </div>
            } @else {
              <div class="flex flex-col sm:flex-row gap-3">
                <div class="relative flex-1">
                  <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">🔍</span>
                  <input type="text" [(ngModel)]="tempLocation" placeholder="Enter your state or city" class="w-full pl-9 pr-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white text-slate-800">
                </div>
              </div>
            }
          </div>

          <!-- Bio Card -->
          <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div class="flex justify-between items-center mb-6">
              <h3 class="text-lg font-bold text-slate-900">Bio</h3>
              @if (!isEditingBio) {
                <button (click)="editBio()" class="px-4 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 flex items-center gap-1 transition">
                  ✏️ Edit
                </button>
              } @else {
                <div class="flex gap-2">
                  <button (click)="isEditingBio = false" class="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 transition">Cancel</button>
                  <button (click)="saveBio()" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition shadow-sm">Save</button>
                </div>
              }
            </div>

            @if (!isEditingBio) {
              <p class="text-sm text-slate-600 leading-relaxed">{{ bio || 'No biography written yet.' }}</p>
            } @else {
              <textarea [(ngModel)]="tempBio" rows="4" class="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white text-slate-800" placeholder="Tell us about yourself..."></textarea>
            }
          </div>

          <!-- Toggle Options / Additional profile tasks -->
          <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <h3 class="text-lg font-bold text-slate-900">Additional Steps</h3>
            <div class="flex items-center justify-between border-b pb-3">
              <div>
                <h4 class="text-sm font-semibold text-slate-800">Email Notifications</h4>
                <p class="text-xs text-slate-500">Stay updated on risk reports and policy updates</p>
              </div>
              <input type="checkbox" [(ngModel)]="notificationsEnabled" (change)="recalculateProgress()" class="w-5 h-5 accent-blue-600 cursor-pointer">
            </div>
            <div class="flex items-center justify-between">
              <div>
                <h4 class="text-sm font-semibold text-slate-800">Bank Details</h4>
                <p class="text-xs text-slate-500">Provide bank information for seamless claims processing</p>
              </div>
              <input type="checkbox" [(ngModel)]="bankDetailsAdded" (change)="recalculateProgress()" class="w-5 h-5 accent-blue-600 cursor-pointer">
            </div>
          </div>

          <!-- Change Password Section -->
          <app-change-password></app-change-password>
        </div>

        <!-- Right Column (1/3 width) - Profile Completion Card -->
        <div class="space-y-6">
          <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col items-center">
            <h3 class="text-base font-bold text-slate-800 mb-6 text-center w-full">Complete your profile</h3>
            
            <!-- Circular Progress Chart -->
            <div class="relative w-36 h-36 mb-6">
              <svg class="w-full h-full" viewBox="0 0 100 100">
                <!-- Background track -->
                <circle cx="50" cy="50" r="40" fill="none" stroke="#e2e8f0" stroke-width="10" />
                <!-- Active circle progress -->
                <circle cx="50" cy="50" r="40" fill="none" stroke="#10b981" stroke-width="10"
                  stroke-linecap="round" [attr.stroke-dasharray]="2 * 3.14159 * 40"
                  [attr.stroke-dashoffset]="progressStrokeDashoffset()" transform="rotate(-90 50 50)"
                  style="transition: stroke-dashoffset 0.8s ease" />
              </svg>
              <div class="absolute inset-0 flex items-center justify-center">
                <span class="text-2xl font-bold text-slate-800">{{ progressPercent }}%</span>
              </div>
            </div>

            <!-- Checklist -->
            <div class="w-full space-y-3 mt-4 border-t pt-6">
              <!-- Item 1: Setup account -->
              <div class="flex items-center justify-between text-sm">
                <div class="flex items-center gap-2">
                  <span class="text-emerald-500 font-bold">✓</span>
                  <span class="text-slate-600">Setup account</span>
                </div>
                <span class="text-slate-400 font-semibold">10%</span>
              </div>

              <!-- Item 2: Upload photo -->
              <div class="flex items-center justify-between text-sm">
                <div class="flex items-center gap-2">
                  @if (hasPhoto()) {
                    <span class="text-emerald-500 font-bold">✓</span>
                  } @else {
                    <span class="text-slate-300">✕</span>
                  }
                  <span class="text-slate-600" [class.line-through]="hasPhoto()">Upload your photo</span>
                </div>
                <span class="text-slate-400 font-semibold" [class.text-emerald-500]="hasPhoto()">5%</span>
              </div>

              <!-- Item 3: Personal Info -->
              <div class="flex items-center justify-between text-sm">
                <div class="flex items-center gap-2">
                  @if (hasPersonalInfo()) {
                    <span class="text-emerald-500 font-bold">✓</span>
                  } @else {
                    <span class="text-slate-300">✕</span>
                  }
                  <span class="text-slate-600" [class.line-through]="hasPersonalInfo()">Personal Info</span>
                </div>
                <span class="text-slate-400 font-semibold" [class.text-emerald-500]="hasPersonalInfo()">10%</span>
              </div>

              <!-- Item 4: Location -->
              <div class="flex items-center justify-between text-sm">
                <div class="flex items-center gap-2">
                  @if (hasLocation()) {
                    <span class="text-emerald-500 font-bold">✓</span>
                  } @else {
                    <span class="text-slate-300">✕</span>
                  }
                  <span class="text-slate-600" [class.line-through]="hasLocation()">Location</span>
                </div>
                <span class="text-slate-400 font-semibold" [class.text-emerald-500]="hasLocation()">+20%</span>
              </div>

              <!-- Item 5: Biography -->
              <div class="flex items-center justify-between text-sm">
                <div class="flex items-center gap-2">
                  @if (hasBio()) {
                    <span class="text-emerald-500 font-bold">✓</span>
                  } @else {
                    <span class="text-slate-300">✕</span>
                  }
                  <span class="text-slate-600" [class.line-through]="hasBio()">Biography</span>
                </div>
                <span class="text-slate-400 font-semibold" [class.text-emerald-500]="hasBio()">15%</span>
              </div>

              <!-- Item 6: Notifications -->
              <div class="flex items-center justify-between text-sm">
                <div class="flex items-center gap-2">
                  @if (notificationsEnabled) {
                    <span class="text-emerald-500 font-bold">✓</span>
                  } @else {
                    <span class="text-slate-300">✕</span>
                  }
                  <span class="text-slate-600" [class.line-through]="notificationsEnabled">Notifications</span>
                </div>
                <span class="text-slate-400 font-semibold" [class.text-emerald-500]="notificationsEnabled">+10%</span>
              </div>

              <!-- Item 7: Bank Details -->
              <div class="flex items-center justify-between text-sm">
                <div class="flex items-center gap-2">
                  @if (bankDetailsAdded) {
                    <span class="text-emerald-500 font-bold">✓</span>
                  } @else {
                    <span class="text-slate-300">✕</span>
                  }
                  <span class="text-slate-600" [class.line-through]="bankDetailsAdded">Bank details</span>
                </div>
                <span class="text-slate-400 font-semibold" [class.text-emerald-500]="bankDetailsAdded">+30%</span>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    textarea {
      resize: vertical;
    }
    
    /* Scoped Style Overrides for Visibility & Premium Aesthetics */
    .avatar-initials {
      color: #ffffff !important;
      font-weight: 700 !important;
    }
    
    /* Force text colors inside white/slate-50 buttons to have high contrast */
    button.bg-white,
    button.bg-slate-50,
    button.bg-slate-100 {
      color: #334155 !important;
      border: 1px solid #cbd5e1 !important;
    }
    
    button.bg-white:hover,
    button.bg-slate-50:hover,
    button.bg-slate-100:hover {
      color: #0f172a !important;
      background-color: #f8fafc !important;
      border-color: #94a3b8 !important;
    }

    button.text-slate-500 {
      color: #64748b !important;
    }

    button.text-slate-500:hover {
      color: #334155 !important;
    }
  `]
})
export class Profile implements OnInit {
  private customerService = inject(CustomerService);

  name: string = '';
  email: string = '';
  phone: string = '';
  location: string = '';
  bio: string = '';
  avatarUrl: string = '';
  
  notificationsEnabled: boolean = false;
  bankDetailsAdded: boolean = false;
  progressPercent: number = 10;

  // Temp editing fields
  tempName: string = '';
  tempEmail: string = '';
  tempPhone: string = '';
  tempLocation: string = '';
  tempBio: string = '';

  isEditingPersonal: boolean = false;
  isEditingLocation: boolean = false;
  isEditingBio: boolean = false;

  ngOnInit() {
    const storedEmail = localStorage.getItem('email');
    if (storedEmail) {
      this.email = storedEmail;
      const namePart = storedEmail.split('@')[0];
      this.name = namePart.charAt(0).toUpperCase() + namePart.slice(1);
    }

    this.customerService.getDashboardStats().subscribe({
      next: (data) => {
        if (data.customerName) {
          this.name = data.customerName;
        }
        this.recalculateProgress();
      },
      error: () => {
        this.recalculateProgress();
      }
    });
  }

  getInitials(): string {
    if (!this.name) return 'U';
    const parts = this.name.split(' ');
    if (parts.length > 1) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return this.name.substring(0, 2).toUpperCase();
  }

  hasPhoto(): boolean {
    return !!this.avatarUrl;
  }

  hasPersonalInfo(): boolean {
    return !!(this.name && this.email && this.phone);
  }

  hasLocation(): boolean {
    return !!this.location;
  }

  hasBio(): boolean {
    return !!this.bio;
  }

  recalculateProgress() {
    let total = 10; // Setup account is always true (10%)
    if (this.hasPhoto()) total += 5;
    if (this.hasPersonalInfo()) total += 10;
    if (this.hasLocation()) total += 20;
    if (this.hasBio()) total += 15;
    if (this.notificationsEnabled) total += 10;
    if (this.bankDetailsAdded) total += 30;
    this.progressPercent = total;
  }

  progressStrokeDashoffset(): number {
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    return circumference - (this.progressPercent / 100) * circumference;
  }

  // Personal Info Edit
  editPersonal() {
    this.tempName = this.name;
    this.tempEmail = this.email;
    this.tempPhone = this.phone;
    this.isEditingPersonal = true;
  }

  savePersonalEdit() {
    this.name = this.tempName;
    this.email = this.tempEmail;
    this.phone = this.tempPhone;
    this.isEditingPersonal = false;
    this.recalculateProgress();
  }

  cancelPersonalEdit() {
    this.isEditingPersonal = false;
  }

  // Location Edit
  editLocation() {
    this.tempLocation = this.location;
    this.isEditingLocation = true;
  }

  saveLocation() {
    this.location = this.tempLocation;
    this.isEditingLocation = false;
    this.recalculateProgress();
  }

  // Bio Edit
  editBio() {
    this.tempBio = this.bio;
    this.isEditingBio = true;
  }

  saveBio() {
    this.bio = this.tempBio;
    this.isEditingBio = false;
    this.recalculateProgress();
  }

  onFileSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.avatarUrl = e.target.result;
        this.recalculateProgress();
      };
      reader.readAsDataURL(file);
    }
  }
}
