import { Component, OnInit, ChangeDetectorRef, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { CustomerService } from '../services/customer.service';
import { Subject, BehaviorSubject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
    standalone: true,
    imports: [CommonModule, FormsModule, RouterLink],
    templateUrl: './claims.html'
})
export class Claims implements OnInit {

    claims: any[] = [];
    loading = true;

    // Modal
    showModal = false;
    myIncidents: any[] = [];
    incidentsLoading = false;
    
    // Refresh trigger
    private refresh$ = new BehaviorSubject<void>(undefined);
    private destroy$ = new Subject<void>();
    
    // Professional Claim Form Data
    claimData = { 
        incidentId: null as number | null, 
        claimAmount: null as number | null,
        bankAccountNumber: '',
        bankIfscCode: '',
        policeReportFiled: false,
        policeReportNumber: '',
        claimDescription: ''
    };
    
    submitting = false;
    errorMsg = '';
    successMsg = '';

    selectedSettlement: any = null;
    receiptLoading = false;
    loadingReceiptId: number | null = null;

    private service = inject(CustomerService);
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private cdr = inject(ChangeDetectorRef);

    ngOnInit() {
        this.refresh$.pipe(takeUntil(this.destroy$)).subscribe(() => {
            this.loadClaims();
            this.loadMyIncidents();
        });
        this.route.queryParams.subscribe(params => {
            if (params['openModal'] === 'true') {
                const incidentId = params['incidentId'] ? Number(params['incidentId']) : null;
                // Use setTimeout to ensure change detection picks up modal opening state
                setTimeout(() => {
                    this.openModal(incidentId);
                }, 0);
            }
        });
    }
    loadClaims() {
        this.loading = true;
        this.cdr.detectChanges();
        this.service.getClaims().pipe(takeUntil(this.destroy$)).subscribe({
            next: (data: any[]) => { this.claims = data; this.loading = false; this.cdr.detectChanges(); },
            error: () => { this.loading = false; this.cdr.detectChanges(); }
        });
    }

    loadMyIncidents() {
        this.incidentsLoading = true;
        this.cdr.detectChanges();
        this.service.getMyIncidents().pipe(takeUntil(this.destroy$)).subscribe({
            next: (data: any[]) => {
                this.myIncidents = data;
                this.incidentsLoading = false;
                this.cdr.detectChanges();
            },
            error: () => {
                this.incidentsLoading = false;
                this.errorMsg = 'Could not load your incidents. Please try refreshing.';
                this.cdr.detectChanges();
            }
        });
    }

    openModal(preselectIncidentId?: number | null) {
        this.errorMsg = '';
        this.successMsg = '';
        
        // Reset form
        this.claimData = { 
            incidentId: preselectIncidentId || null, 
            claimAmount: null,
            bankAccountNumber: '',
            bankIfscCode: '',
            policeReportFiled: false,
            policeReportNumber: '',
            claimDescription: '' 
        };
        
        this.showModal = true;
        this.cdr.detectChanges();
    }

    closeModal() { this.showModal = false; this.cdr.detectChanges(); }

    submitClaim() {
        this.errorMsg = '';
        const d = this.claimData;

        if (!d.incidentId || !d.claimAmount || !d.bankAccountNumber || !d.bankIfscCode || !d.claimDescription) {
            this.errorMsg = 'Please fill all required fields marked with *';
            this.cdr.detectChanges();
            return;
        }

        // Validate Bank Account (9-18 digits)
        const accRegex = /^[0-9]{9,18}$/;
        if (!accRegex.test(d.bankAccountNumber)) {
            this.errorMsg = 'Bank account must be 9-18 digits only';
            this.cdr.detectChanges();
            return;
        }

        // Validate IFSC (Standard 11 char format)
        const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
        if (!ifscRegex.test(d.bankIfscCode.toUpperCase())) {
            this.errorMsg = 'Invalid IFSC format. Example: HDFC0001234';
            this.cdr.detectChanges();
            return;
        }
        
        d.bankIfscCode = d.bankIfscCode.toUpperCase();
        this.submitting = true;
        this.cdr.detectChanges();
        this.service.fileClaim(this.claimData).subscribe({
            next: () => {
                this.submitting = false;
                this.showModal = false;
                this.successMsg = 'Claim successfully submitted! Our Claims Officer will review it shortly.';
                this.refresh$.next();
                // Clear query params so it doesn't try to open modal again on refresh
                this.router.navigate([], { queryParams: {} });
                window.scrollTo({ top: 0, behavior: 'smooth' });
                this.cdr.detectChanges();
            },
            error: (err) => {
                this.submitting = false;
                this.errorMsg = err.error?.message || 'Failed to submit claim.';
                this.cdr.detectChanges();
            }
        });
    }

    getStatusColor(status: string) {
        const s = (status || '').toUpperCase();
        if (s === 'PENDING' || s === 'UNDER_INVESTIGATION') return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
        if (s === 'APPROVED' || s === 'SETTLED') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
        if (s === 'REJECTED') return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    }

    viewSettlement(c: any) {
        if (!c.id) return;
        this.receiptLoading = true;
        this.loadingReceiptId = c.id;
        console.log('Fetching receipt for claim #', c.id);
        this.cdr.detectChanges();
        
        this.service.getClaimById(c.id).pipe(takeUntil(this.destroy$)).subscribe({
            next: (fullClaim) => {
                console.log('Receipt data received:', fullClaim);
                this.selectedSettlement = fullClaim;
                this.receiptLoading = false;
                this.loadingReceiptId = null;
                this.cdr.detectChanges();
            },
            error: (err) => {
                console.error('Failed to load receipt:', err);
                this.receiptLoading = false;
                this.loadingReceiptId = null;
                this.errorMsg = 'Failed to load receipt details. Please try again.';
                this.cdr.detectChanges();
            }
        });
    }

    closeSettlement() {
        this.selectedSettlement = null;
        this.cdr.detectChanges();
    }

    printSettlement() {
        window.print();
    }

    // Helper to handle weird date formats from backend (sometimes numeric arrays, sometimes strings)
    parseDate(val: any): any {
        if (!val) return null;
        if (Array.isArray(val)) {
            // [yyyy, mm, dd, hh, mi, ss, ns]
            return new Date(val[0], val[1] - 1, val[2], val[3] || 0, val[4] || 0, val[5] || 0);
        }
        if (typeof val === 'string' && val.includes(',')) {
            const parts = val.split(',').map(Number);
            return new Date(parts[0], parts[1] - 1, parts[2], parts[3] || 0, parts[4] || 0, parts[5] || 0);
        }
        return val;
    }

    ngOnDestroy() {
        this.destroy$.next();
        this.destroy$.complete();
    }
}