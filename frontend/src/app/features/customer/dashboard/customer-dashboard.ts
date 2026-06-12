import { Component, inject, signal, computed, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
//Signals- store reactive data,computed()-dervied values
import { CommonModule } from '@angular/common';
//for directives
import { RouterLink, Router, NavigationEnd } from '@angular/router';
//router link-html navigation, router-programmatic navigation, navigation end : detect page change
import { FormsModule } from '@angular/forms';
//for ngModel
import { CustomerService } from '../services/customer.service';
import { filter, startWith, switchMap, tap, catchError } from 'rxjs/operators';
//catchError-handle errors, filter-filter events, startWith-initial value, switchMap-map to new observable, tap-side effects
import { of, BehaviorSubject, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './customer-dashboard.html'
})
export class CustomerDashboard {
  private service = inject(CustomerService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private destroy$ = new Subject<void>();

  // Trigger data fetch on navigation to ensure freshness
  //Whenever user navigates -> Trigger API reload
  private refresh$ = new BehaviorSubject<void>(undefined);

  loading = signal(true);
  dashboardData = signal<any>({});
  claimsList = signal<any[]>([]);

  // Savings Simulator Signals
  savingsMFA = signal(false);
  savingsISO = signal(false);

  simulatedSavings = computed(() => {
    let savings = 0;
    if (this.savingsMFA()) savings += 45000;
    if (this.savingsISO()) savings += 70000;
    return savings;
  });

  simulatedPremium = computed(() => {
    const base = Number(this.dashboardData()?.calculatedPremium ?? 300000);
    return Math.max(0, base - this.simulatedSavings());
  });

  ngOnInit() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      startWith(null),
      takeUntil(this.destroy$)
    ).subscribe(() => {
      this.loadData();
    });

    this.refresh$.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.loadData();
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadData() {
    this.claimsList.set([]); // Clear current list for visual feedback
    this.loading.set(true);
    this.cdr.detectChanges();

    this.service.getDashboardStats().pipe(takeUntil(this.destroy$)).subscribe({
      next: (data: any) => {
        this.dashboardData.set(data);
        this.loading.set(false);
        this.cdr.detectChanges();
      },
      error: () => {
        this.dashboardData.set({});
        this.loading.set(false);
        this.cdr.detectChanges();
      }
    });

    this.service.getClaims().pipe(takeUntil(this.destroy$)).subscribe({
      next: (data: any) => {
        this.claimsList.set(data);
        this.cdr.detectChanges();
      },
      error: () => {
        this.claimsList.set([]);
        this.cdr.detectChanges();
      }
    });
  }

  // Modal State Signals
  showClaimModal = signal(false);
  //fetchedin ui to show user incidents,
  //user incidents dropdown
  myIncidents = signal<any[]>([]);

  claimSubmitting = signal(false);
  //claim submission status
  //button loading 
  claimError = signal('');
  //claim error message
  claimData = signal({ incidentId: null as number | null, claimAmount: null as number | null });
  //claim form data

  today = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  // Computed Properties for Display Logic
  riskScore = computed(() => this.dashboardData()?.latestRiskScore ?? null);
  //riskscore in ui
  riskLevel = computed(() => this.dashboardData()?.latestRiskLevel ?? 'UNKNOWN');
  // risklevel circular graph
  riskStrokeDashoffset = computed(() => {
    const circumference = 2 * Math.PI * 40;
    const score = this.riskScore() ?? 0;
    return circumference - (score / 100) * circumference;
  });

  getStatusColor(status: string) {
    const s = (status || '').toUpperCase();
    if (s === 'PENDING' || s === 'UNDER_INVESTIGATION') return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    if (s === 'APPROVED' || s === 'SETTLED') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    if (s === 'REJECTED') return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
    return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
  }

  riskColor = computed(() => {
    const level = this.riskLevel()?.toUpperCase();
    if (level === 'LOW') return '#10b981';
    if (level === 'HIGH') return '#ef4444';
    return '#f59e0b';
  });
  //for totalcoverage
  coverageDisplay = computed(() => {
    const val = this.dashboardData()?.totalCoverage ?? 0;
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(0)} L`;
    if (val > 0) return `₹${val}`;
    return '—';
  });
  //converts rupee string to lakh or crore
  premiumDisplay = computed(() => {
    const val = Number(this.dashboardData()?.calculatedPremium ?? 0);
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} L`;
    if (val > 0) return `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
    return '—';
  });

  coverageGrantedDisplay = computed(() => {
    const val = Number(this.dashboardData()?.coverageAmount ?? 0);
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(0)} L`;
    if (val > 0) return `₹${val.toLocaleString('en-IN')}`;
    return '—';
  });

  policyLimitDisplay = computed(() => {
    const val = Number(this.dashboardData()?.policyLimit ?? 0);
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(0)} L`;
    if (val > 0) return `₹${val.toLocaleString('en-IN')}`;
    return '—';
  });

  deductibleDisplay = computed(() => {
    const val = Number(this.dashboardData()?.deductible ?? 0);
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} L`;
    if (val > 0) return `₹${val.toLocaleString('en-IN')}`;
    return '—';
  });

  exclusionsList = computed(() => {
    const exc = this.dashboardData()?.exclusions;
    if (!exc) return [];
    if (exc.includes('. ')) {
      return exc.split('. ').map((s: string) => s.trim()).filter((s: string) => s.length > 0)
        .map((s: string) => s.endsWith('.') ? s : s + '.');
    }
    return [exc];
  });

  claimedDisplay = computed(() => {
    const val = this.dashboardData()?.claimedAmountYearly ?? 0;
    if (val >= 100000) return `₹${(val / 100000).toFixed(0)}L`;
    return `₹${val}`;
  });

  openClaimModal() {
    this.claimError.set('');
    this.claimData.set({ incidentId: null, claimAmount: null });
    this.showClaimModal.set(true);
    this.service.getMyIncidents().subscribe((incidents: any[]) => {
      this.myIncidents.set(incidents);
    });
  }
  // User clicks "File Claim"
  // ↓
  // openClaimModal()

  // ↓ reset form
  // claimData = empty

  // ↓ clear errors
  // claimError = ''

  // ↓ open modal
  // showClaimModal = true

  // ↓ API call
  // GET /incidents/my

  // ↓ store data
  // myIncidents = response

  // ↓ dropdown shows incidents
  closeClaimModal() {
    this.showClaimModal.set(false);
  }
  //user clicks close-> showclaimmodal=false->modal disappears
  submitClaim() {
    const data = this.claimData();
    if (!data.incidentId || !data.claimAmount) {
      this.claimError.set('Please select an incident and enter a claim amount.');
      return;
    }
    this.claimSubmitting.set(true);
    this.service.fileClaim(data).subscribe({
      next: () => {
        this.claimSubmitting.set(false);
        this.showClaimModal.set(false);
        // Force refresh by navigating to same route or handling internally (handled by service normally, but here we can just reload the router)
        this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
          this.router.navigate(['/customer/dashboard']);
        });
      },
      error: (err: any) => {
        this.claimSubmitting.set(false);
        this.claimError.set(err.error?.message || 'Failed to file claim.');
      }
    });
  }
  //complete claim process get data->vlidation->loading start->api call->sucess->error->close modal->refresh

  updateClaimData(field: 'incidentId' | 'claimAmount', value: any) {
    this.claimData.update(curr => ({ ...curr, [field]: value }));
  }

  parseDate(val: any): any {
    if (!val) return null;
    if (Array.isArray(val)) {
      return new Date(val[0], val[1] - 1, val[2], val[3] || 0, val[4] || 0, val[5] || 0);
    }
    if (typeof val === 'string' && val.includes(',')) {
      const parts = val.split(',').map(Number);
      return new Date(parts[0], parts[1] - 1, parts[2], parts[3] || 0, parts[4] || 0, parts[5] || 0);
    }
    return val;
  }
}