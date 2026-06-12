import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CustomerService } from '../services/customer.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
    standalone: true,
    imports: [CommonModule, RouterLink, FormsModule],
    templateUrl: './subscriptions.html'
})
export class Subscriptions implements OnInit {

    private notificationService = inject(NotificationService);
    declarationTicked = false;
    termsTicked = false;
    privacyTicked = false;
    showTermsModal = false;
    showPrivacyModal = false;
    subscriptions: any[] = [];
    loading = true;
    selectedPlan: any = null;
    paying = false;

    private service = inject(CustomerService);

    ngOnInit(): void {
        this.loadSubs();
    }

    loadSubs() {
        this.loading = true;
        this.service.getSubscriptions().subscribe({
            next: (data) => { this.subscriptions = data; this.loading = false; },
            error: () => { this.loading = false; }
        });
    }

    viewPlan(s: any) {
        this.selectedPlan = s;
        this.declarationTicked = false;
        this.termsTicked = false;
        this.privacyTicked = false;
    }

    closePlan() {
        this.selectedPlan = null;
    }

    openTerms() {
        this.showTermsModal = true;
    }

    closeTerms() {
        this.showTermsModal = false;
    }

    openPrivacy() {
        this.showPrivacyModal = true;
    }

    closePrivacy() {
        this.showPrivacyModal = false;
    }

    payPlan() {
        if (!this.selectedPlan) return;
        this.paying = true;
        this.service.paySubscription(this.selectedPlan.id).subscribe({
            next: () => {
                this.paying = false;
                this.selectedPlan = null;
                this.notificationService.showSuccess('Payment successful! Your policy is now ACTIVE.');
                window.location.reload();
            },
            error: (err) => {
                this.paying = false;
                this.notificationService.showError('Payment failed.');
            }
        });
    }

    getStatusClass(status: string) {
        const map: any = {
            ACTIVE: 'badge-approved', PENDING_PAYMENT: 'badge-info',
            APPROVED: 'badge-approved', PENDING: 'badge-pending', REJECTED: 'badge-rejected'
        };
        return map[status] || 'badge-pending';
    }

    getPipelineSteps(status: string) {
        const steps = [
            { label: 'Submitted', key: 'SUBMITTED' },
            { label: 'Under Review', key: 'UNDER_REVIEW' },
            { label: 'Approved', key: 'APPROVED' },
            { label: 'Payment', key: 'PAYMENT' },
            { label: 'Active', key: 'ACTIVE' }
        ];

        let activeIndex = 0;
        let isRejected = status === 'REJECTED';

        if (status === 'PENDING') {
            activeIndex = 1; // Under Review
        } else if (status === 'REJECTED') {
            activeIndex = 2; // Approved failed
        } else if (status === 'PENDING_PAYMENT') {
            activeIndex = 3; // Payment stage
        } else if (status === 'ACTIVE' || status === 'APPROVED') {
            activeIndex = 4; // Active / approved
        }

        return steps.map((s, idx) => {
            let state: 'completed' | 'active' | 'pending' | 'failed' = 'pending';
            if (isRejected && idx === 2) {
                state = 'failed';
            } else if (idx < activeIndex) {
                state = 'completed';
            } else if (idx === activeIndex) {
                state = isRejected ? 'failed' : 'active';
            }
            return { ...s, state };
        });
    }

    getImprovementTips(sub: any): string[] {
        const tips: string[] = [];
        if (!sub?.riskAssessment) return ['Implement basic security controls like Firewalls and MFA.'];
        const ra = sub.riskAssessment;
        if (!ra.mfaEnabled) tips.push('Enforce Multi-Factor Authentication (MFA) across all corporate accounts.');
        if (!ra.encryptionEnabled) tips.push('Enable full-disk and database-level encryption for sensitive customer/organizational data.');
        if (!ra.backupAvailable) tips.push('Establish a routine automated backup cycle with immutable/offsite copies to withstand ransomware.');
        if (!ra.firewallEnabled) tips.push('Install and audit commercial-grade firewalls on corporate network perimeters.');
        if (!ra.iso27001Certified) tips.push('Consider working towards ISO/IEC 27001 standard certification to validate security posture.');
        if (!ra.hasDataPrivacyOfficer) tips.push('Formally appoint a Dedicated Data Privacy Officer (DPO) to oversee data privacy controls.');
        if (ra.previousIncidentCount && ra.previousIncidentCount > 0) {
            tips.push('Conduct an external cybersecurity audit to prove remediation of past incidents.');
        }
        if (tips.length === 0) {
            tips.push('Maintain compliance and re-apply in 30 days.');
        }
        return tips;
    }

    coverageFmt(val: number) {
        if (!val) return '₹0';
        if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)} Cr`;
        if (val >= 100000) return `₹${(val / 100000).toFixed(0)} L`;
        return `₹${val}`;
    }

    downloadPdf(plan: any) {
        if (!plan) return;

        const html2pdf = (window as any).html2pdf;
        if (!html2pdf) {
            this.notificationService.showError('PDF export library is still loading. Please wait a moment and try again.');
            return;
        }

        const ref = this.getPolicyRef(plan);
        const company = plan.customer?.companyName || 'Nexora Technologies Pvt. Ltd.';
        const effective = this.getStartDateFormatted(plan);
        const policyName = plan.policy?.policyName;
        const tenure = `${plan.tenureMonths || plan.policy?.durationMonths || 12} months`;
        const dateRange = this.getEffectiveDateRange(plan);
        const coverage = this.coverageFmt(plan.coverageAmount);
        const monthly = new Intl.NumberFormat('en-IN').format(plan.calculatedPremium);
        const annual = new Intl.NumberFormat('en-IN').format(plan.calculatedPremium * 12);
        const deductible = new Intl.NumberFormat('en-IN').format(plan.deductible);
        const incidentLimit = new Intl.NumberFormat('en-IN').format(plan.policyLimit || plan.coverageAmount * 0.8);
        const score = this.getSecurityScore(plan);
        const offset = this.getStrokeDashOffset(score);

        // Build coverage breakdown HTML
        const breakdownItems = this.getCoverageBreakdown(plan);
        let breakdownHtml = '';
        for (const item of breakdownItems) {
            breakdownHtml += `
              <div class="cover-row">
                <div style="flex:1">
                  <div class="cover-name">${item.name}</div>
                  <div class="cover-sub">${item.desc}</div>
                  <div class="cover-bar-bg">
                    <div class="cover-bar" style="width: ${item.pct}%"></div>
                  </div>
                </div>
                <div class="cover-amt">₹${new Intl.NumberFormat('en-IN').format(item.amount)}</div>
              </div>
            `;
        }

        // Build exclusions HTML
        const exclusions = this.getExclusionsList(plan);
        let exclusionsHtml = '';
        for (const excl of exclusions) {
            exclusionsHtml += `
              <div class="excl-item">
                <span class="excl-cross">✕</span>
                <span>${excl}</span>
              </div>
            `;
        }

        // Build risk controls HTML
        const controls = this.getRiskControls(plan);
        let controlsHtml = '';
        for (const control of controls) {
            const isPass = control.status.includes('Pass') || control.status.includes('✓');
            controlsHtml += `
              <div class="score-row">
                <span>${control.label}</span>
                <span class="${isPass ? 'text-pass' : 'text-fail'}">${control.status}</span>
              </div>
              <div class="score-bar-bg">
                <div class="score-bar-fill" style="width: ${control.pct}%; background: ${isPass ? '#166534' : '#991b1b'}"></div>
              </div>
            `;
        }

        // Build roadmap HTML
        const roadmap = this.getImprovementRoadmap(plan);
        let roadmapHtml = '';
        for (const road of roadmap) {
            roadmapHtml += `
              <div class="improve-row">
                <div class="improve-action">${road.action}</div>
                <div class="improve-saving">${road.saving}</div>
                <div class="improve-note">${road.note}</div>
              </div>
            `;
        }
        if (roadmap.length === 0) {
            roadmapHtml = `
              <div class="improve-row">
                <div class="improve-action">Premium optimization complete</div>
                <div class="improve-saving">Maximum discounts applied</div>
                <div class="improve-note">Your security posture is fully optimized!</div>
              </div>
            `;
        }

        const notes = this.getUnderwriterNotes(plan);
        const initials = this.getUnderwriterInitials(plan);
        const uwName = this.getUnderwriterName(plan);
        const uwDate = this.getUnderwriterDate(plan);

        // Complete PDF document structure with static styled classes
        const element = document.createElement('div');
        element.style.padding = '35px';
        element.style.backgroundColor = '#ffffff';
        element.innerHTML = `
          <style>
            .pdf-doc {
              font-family: 'Space Grotesk', 'Inter', sans-serif;
              color: #2d3748;
              line-height: 1.5;
              font-size: 13px;
            }
            .header {
              border-bottom: 2px solid #800020;
              padding-bottom: 12px;
              margin-bottom: 20px;
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
            }
            .header-left h1 {
              color: #002b49;
              font-size: 22px;
              margin: 0 0 4px 0;
              font-weight: 700;
            }
            .header-left p {
              font-size: 11px;
              color: #718096;
              margin: 0;
            }
            .header-right {
              text-align: right;
            }
            .header-right .ref {
              font-family: monospace;
              font-size: 12px;
              font-weight: bold;
              color: #002b49;
              margin: 0;
            }
            .header-right .badge {
              font-size: 11px;
              color: #085041;
              background: #E1F5EE;
              padding: 2px 8px;
              border-radius: 10px;
              font-weight: bold;
              display: inline-block;
              margin-top: 4px;
            }
            .section-title {
              font-size: 12px;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.05em;
              color: #718096;
              margin: 15px 0 8px 0;
              border-bottom: 1px solid #e2e8f0;
              padding-bottom: 3px;
            }
            .grid-2 {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 10px;
            }
            .grid-3 {
              display: grid;
              grid-template-columns: 1fr 1fr 1fr;
              gap: 10px;
            }
            .card {
              background: #f7fafc;
              border: 1px solid #e2e8f0;
              border-radius: 6px;
              padding: 8px 12px;
            }
            .card-label {
              font-size: 10px;
              color: #718096;
              margin-bottom: 2px;
              text-transform: uppercase;
            }
            .card-val {
              font-size: 14px;
              font-weight: bold;
              color: #002b49;
            }
            .card-val.red {
              color: #991b1b;
            }
            .card-val.accent {
              color: #800020;
            }
            .card-sub {
              font-size: 9px;
              color: #a0aec0;
            }
            .cover-row {
              padding: 6px 0;
              border-bottom: 1px solid #edf2f7;
            }
            .cover-name {
              font-weight: bold;
              color: #002b49;
            }
            .cover-sub {
              font-size: 10px;
              color: #718096;
            }
            .cover-bar-bg {
              background: #edf2f7;
              height: 4px;
              border-radius: 2px;
              margin-top: 4px;
              width: 100%;
            }
            .cover-bar {
              background: #800020;
              height: 4px;
              border-radius: 2px;
            }
            .cover-amt {
              font-weight: bold;
              color: #002b49;
              text-align: right;
              margin-top: -15px;
            }
            .excl-item {
              font-size: 11px;
              margin-bottom: 4px;
              color: #4a5568;
            }
            .excl-cross {
              color: #991b1b;
              margin-right: 6px;
              font-weight: bold;
            }
            .score-container {
              display: flex;
              align-items: center;
              gap: 20px;
              margin-top: 10px;
            }
            .score-details {
              flex: 1;
            }
            .score-row {
              display: flex;
              justify-content: space-between;
              font-size: 11px;
              margin-bottom: 2px;
            }
            .text-pass {
              color: #166534;
              font-weight: bold;
            }
            .text-fail {
              color: #991b1b;
              font-weight: bold;
            }
            .score-bar-bg {
              background: #edf2f7;
              height: 4px;
              border-radius: 2px;
              margin-bottom: 6px;
            }
            .score-bar-fill {
              height: 4px;
              border-radius: 2px;
            }
            .risk-pill-container {
              display: flex;
              flex-wrap: wrap;
              gap: 6px;
              margin-top: 8px;
            }
            .risk-pill {
              font-size: 10px;
              padding: 2px 8px;
              border-radius: 10px;
              font-weight: bold;
              background: #edf2f7;
              color: #4a5568;
            }
            .risk-pill.r-high {
              background: #fde8e8;
              color: #9b1c1c;
            }
            .risk-pill.r-med {
              background: #fef08a;
              color: #713f12;
            }
            .risk-pill.r-low {
              background: #d1fae5;
              color: #065f46;
            }
            .uw-box {
              background: #f7fafc;
              border: 1px solid #e2e8f0;
              border-radius: 6px;
              padding: 10px 12px;
              margin-top: 8px;
            }
            .uw-header {
              display: flex;
              align-items: center;
              gap: 8px;
              margin-bottom: 6px;
            }
            .uw-avatar {
              width: 24px;
              height: 24px;
              border-radius: 50%;
              background: #e2e8f0;
              color: #800020;
              font-weight: bold;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 10px;
            }
            .uw-name {
              font-weight: bold;
              color: #002b49;
              font-size: 12px;
            }
            .uw-role {
              font-size: 10px;
              color: #718096;
            }
            .uw-note {
              font-size: 11px;
              color: #4a5568;
              font-style: italic;
            }
            .improve-row {
              background: #f7fafc;
              border: 1px solid #e2e8f0;
              border-radius: 6px;
              padding: 8px 12px;
              margin-bottom: 6px;
            }
            .improve-action {
              font-weight: bold;
              color: #002b49;
            }
            .improve-saving {
              color: #166534;
              font-weight: bold;
              font-size: 11px;
            }
            .improve-note {
              font-size: 10px;
              color: #718096;
            }
            .footer {
              margin-top: 30px;
              border-top: 1px solid #e2e8f0;
              padding-top: 10px;
              font-size: 10px;
              color: #a0aec0;
              display: flex;
              justify-content: space-between;
            }
          </style>
          <div class="pdf-doc">
            <!-- Header -->
            <div class="header">
              <div class="header-left">
                <h1>Review Final Policy Plan</h1>
                <p>${company} &nbsp;·&nbsp; Effective: ${effective}</p>
              </div>
              <div class="header-right">
                <p class="ref">REF: ${ref}</p>
                <span class="badge">UW Approved</span>
              </div>
            </div>

            <!-- Plan Details -->
            <div class="section-title">Plan Details</div>
            <div class="grid-2" style="margin-bottom: 8px;">
              <div class="card">
                <div class="card-label">Policy Name</div>
                <div class="card-val" style="font-size: 12px;">${policyName}</div>
              </div>
              <div class="card">
                <div class="card-label">Policy Tenure</div>
                <div class="card-val">${tenure}</div>
                <div class="card-sub">${dateRange}</div>
              </div>
            </div>
            <div class="grid-3" style="margin-bottom: 10px;">
              <div class="card">
                <div class="card-label">Total Coverage Limit</div>
                <div class="card-val accent">${coverage}</div>
              </div>
              <div class="card">
                <div class="card-label">Monthly Premium</div>
                <div class="card-val red">₹${monthly}</div>
                <div class="card-sub">+ 18% GST</div>
              </div>
              <div class="card">
                <div class="card-label">Annual Premium</div>
                <div class="card-val">₹${annual}</div>
                <div class="card-sub">incl. all taxes</div>
              </div>
            </div>

            <!-- Coverage Breakdown -->
            <div class="section-title">Coverage Breakdown</div>
            <div style="margin-bottom: 10px;">
              ${breakdownHtml}
            </div>

            <!-- Advanced Terms & Exclusions -->
            <div class="section-title">Advanced Terms & Exclusions</div>
            <div class="grid-2" style="margin-bottom: 8px;">
              <div class="card">
                <div class="card-label">Deductible (per claim)</div>
                <div class="card-val">₹${deductible}</div>
              </div>
              <div class="card">
                <div class="card-label">Per-Incident Limit</div>
                <div class="card-val">₹${incidentLimit}</div>
              </div>
            </div>
            <div class="card" style="margin-bottom: 10px;">
              <div class="card-label">Specific Exclusions</div>
              ${exclusionsHtml}
            </div>

            <!-- Risk Assessment Summary -->
            <div class="section-title">Risk Assessment Summary</div>
            <div class="score-container">
              <div style="text-align: center; width: 80px;">
                <svg width="60" height="60" viewBox="0 0 72 72">
                  <circle cx="36" cy="36" r="28" fill="none" stroke="#e2e8f0" stroke-width="8"/>
                  <circle cx="36" cy="36" r="28" fill="none" stroke="#800020" stroke-width="8"
                          stroke-dasharray="176" stroke-dashoffset="${offset}"
                          stroke-linecap="round" transform="rotate(-90 36 36)"/>
                  <text x="36" y="42" text-anchor="middle" font-size="16" font-weight="bold" fill="#800020">${score}</text>
                </svg>
                <div style="font-size: 9px; color: #718096; margin-top: 2px;">Security Score</div>
              </div>
              <div class="score-details">
                ${controlsHtml}
              </div>
            </div>
            <div class="risk-pill-container" style="margin-top: 10px; margin-bottom: 10px;">
              <span class="risk-pill ${this.getRiskBandClass(plan.riskAssessment?.riskLevel)}">Overall Risk: ${this.getRiskBandLabel(plan.riskAssessment?.riskLevel)}</span>
              <span class="risk-pill ${this.getIndustryRiskClass(plan)}">${this.getIndustryRisk(plan)}</span>
              <span class="risk-pill ${this.getDataSensitivityClass(plan)}">Data: ${this.getDataSensitivity(plan)}</span>
              <span class="risk-pill ${this.getThirdPartyExposureClass(plan)}">SaaS: ${this.getThirdPartyExposure(plan)}</span>
              <span class="risk-pill ${this.getClaimsHistoryClass(plan)}">Claims: ${this.getClaimsHistory(plan)}</span>
            </div>

            <!-- Underwriter Notes -->
            <div class="section-title">Underwriter Remarks</div>
            <div class="uw-box" style="margin-bottom: 10px;">
              <div class="uw-header">
                <div class="uw-avatar">${initials}</div>
                <div>
                  <span class="uw-name">${uwName}</span>
                  <span class="uw-role">&nbsp;· Senior Underwriter · ${uwDate}</span>
                </div>
              </div>
              <div class="uw-note">${notes}</div>
            </div>

            <!-- AI Renewal Roadmap -->
            <div class="section-title">AI Premium Optimization Roadmap (for Renewal)</div>
            <div style="margin-bottom: 10px;">
              ${roadmapHtml}
            </div>

            <!-- Footer -->
            <div class="footer">
              <span>Ref: ${ref} &nbsp;·&nbsp; IRDAI Registration No. 142</span>
              <span>© 2026 CyberAssure Private Limited. All Rights Reserved.</span>
            </div>
          </div>
        `;

        const filename = `CyberAssure_Policy_Plan_${plan.id}.pdf`;
        const opt = {
            margin:       0.3,
            filename:     filename,
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2, useCORS: true, logging: false },
            jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
        };

        // Render PDF directly from virtual DOM element (no offscreen append needed)
        html2pdf().from(element).set(opt).save()
            .catch((err: any) => {
                console.error('PDF export error:', err);
                this.notificationService.showError('Failed to generate PDF. Please try again.');
            });
    }

    getPolicyRef(plan: any): string {
        if (!plan) return '';
        const initials = plan.policy?.policyName?.split(' ').map((w: string) => w[0]).join('').toUpperCase() || 'POL';
        return `CA-${initials}-2026-${String(plan.id).padStart(6, '0')}`;
    }

    getEffectiveDateRange(plan: any): string {
        if (!plan) return '';
        const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };
        const start = plan.startDate ? new Date(plan.startDate) : new Date();
        const end = plan.endDate ? new Date(plan.endDate) : new Date(start.getFullYear(), start.getMonth() + (plan.tenureMonths || plan.policy?.durationMonths || 12), start.getDate());
        return `${start.toLocaleDateString('en-GB', options)} – ${end.toLocaleDateString('en-GB', options)}`;
    }

    getStartDateFormatted(plan: any): string {
        if (!plan) return '';
        const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };
        const start = plan.startDate ? new Date(plan.startDate) : new Date();
        return start.toLocaleDateString('en-GB', options);
    }

    getSecurityScore(plan: any): number {
        if (!plan) return 100;
        const score = plan.riskScore ?? plan.riskAssessment?.riskScore ?? 50;
        return Math.max(0, Math.min(100, 100 - score));
    }

    getStrokeDashOffset(score: number): number {
        return 176 - (176 * score) / 100;
    }

    getRiskControls(plan: any) {
        if (!plan || !plan.riskAssessment) return [];
        const ra = plan.riskAssessment;
        return [
            { label: 'MFA enforced', status: ra.mfaEnabled ? '✓ Pass' : '✗ Fail', class: ra.mfaEnabled ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold', barClass: ra.mfaEnabled ? 'bg-emerald-600' : 'bg-rose-600', pct: ra.mfaEnabled ? 100 : 0 },
            { label: 'VAPT conducted', status: ra.firewallEnabled ? '✓ Pass' : '✗ Fail', class: ra.firewallEnabled ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold', barClass: ra.firewallEnabled ? 'bg-emerald-600' : 'bg-rose-600', pct: ra.firewallEnabled ? 100 : 0 },
            { label: 'Patch management', status: ra.encryptionEnabled ? '✓ Pass' : '~ Partial', class: ra.encryptionEnabled ? 'text-emerald-600 font-semibold' : 'text-amber-600 font-semibold', barClass: ra.encryptionEnabled ? 'bg-emerald-600' : 'bg-amber-500', pct: ra.encryptionEnabled ? 100 : 50 },
            { label: 'ISO 27001', status: ra.iso27001Certified ? '✓ Pass' : '✗ Not held', class: ra.iso27001Certified ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold', barClass: ra.iso27001Certified ? 'bg-emerald-600' : 'bg-rose-600', pct: ra.iso27001Certified ? 100 : 0 },
            { label: 'Incident response plan', status: ra.backupAvailable ? '✓ Pass' : '✗ Fail', class: ra.backupAvailable ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold', barClass: ra.backupAvailable ? 'bg-emerald-600' : 'bg-rose-600', pct: ra.backupAvailable ? 100 : 0 }
        ];
    }

    getExclusionsList(plan: any): string[] {
        if (!plan) return [];
        let items: string[] = [];
        if (plan.exclusions) {
            items = plan.exclusions.split(/,|\n/).map((s: string) => s.trim()).filter((s: string) => s.length > 0);
        }
        if (items.length === 0) {
            const ra = plan.riskAssessment;
            if (ra) {
                if (!ra.iso27001Certified) {
                    items.push("Claims arising from non-compliance with ISO 27001 standards where certification was never attempted");
                }
                if (!ra.hasDataPrivacyOfficer) {
                    items.push("Incidents directly attributable to the absence of a Data Privacy Officer (DPO)");
                }
            }
            items.push("Vulnerabilities in open-source dependencies with CVEs older than 90 days at time of exploit");
            const deductibleVal = plan.deductible ? this.formatCurrency(plan.deductible) : '₹2,50,000';
            items.push(`Losses below the ${deductibleVal} deductible threshold`);
        }
        return items;
    }

    formatCurrency(val: number): string {
        return '₹' + new Intl.NumberFormat('en-IN').format(val);
    }

    getCoverageBreakdown(plan: any) {
        if (!plan) return [];
        const limit = plan.policyLimit || (plan.coverageAmount * 0.8) || 700000;
        const policyName = plan.policy?.policyName;
        
        const database: { [key: string]: Array<{ name: string; desc: string; pct: number }> } = {
            "Software Liability Protection": [
                { name: "Client Data Breach Protection", desc: "Forensic IT audit costs, public notification letters, corporate identity support", pct: 85 },
                { name: "Legal Claims & Defense Costs", desc: "Attorney fees, court filing costs, civil settlements from customer lawsuits", pct: 70 },
                { name: "System Restoration & Rebuild", desc: "Direct developer expenses, server rebuilding, code deployment", pct: 50 }
            ],
            "Cloud Service Interruption Plan": [
                { name: "SLA Breach Compensation", desc: "Direct financial refunds and service credits due to clients for downtime", pct: 80 },
                { name: "Cloud Provider Dispute Costs", desc: "Legal and mediation fees required to pursue damages from infrastructure hosts", pct: 60 },
                { name: "Data Loss & Business Recovery", desc: "Reimbursement for database backup reconstruction and lost operational revenue", pct: 45 }
            ],
            "Code Vulnerability Defense": [
                { name: "Zero-day exploit response", desc: "Incident containment, eradication, forensic investigation", pct: 85 },
                { name: "Emergency patch development & deployment", desc: "Dev costs + QA + rollout to all affected clients", pct: 70 },
                { name: "Client notification & credit monitoring", desc: "Legal notices, affected user communication", pct: 55 },
                { name: "Regulatory fine defence", desc: "CERT-In, DPDP Act non-compliance response", pct: 45 },
                { name: "Third-party liability (client losses)", desc: "Legal defence + settlements from client lawsuits", pct: 35 }
            ],
            "Managed Service Provider Shield": [
                { name: "Multi-tenant Breach Liability", desc: "Liability damages and compliance fines from downstream client compromise", pct: 90 },
                { name: "Remote Access Hacking Coverage", desc: "Emergency ransom negotiations, handler fees, data reconstruction", pct: 75 },
                { name: "Client Indemnity Support", desc: "Financial compensation claims from customers for downtime and losses", pct: 60 }
            ],
            "AI / Machine Learning Security": [
                { name: "Model Theft & IP Protection", desc: "Corporate losses, brand rehabilitation, litigation for exfiltrated weights/code", pct: 85 },
                { name: "Data Poisoning Recovery", desc: "Data cleaning, pipeline auditing, retraining compute costs", pct: 65 },
                { name: "Algorithmic Bias Defense", desc: "Legal defense costs and regulatory fines from compliance litigation", pct: 50 }
            ]
        };

        const categories = database[policyName] || [
            { name: "Direct Incident Recovery", desc: "Immediate digital forensics, database recovery, and containment", pct: 80 },
            { name: "Third-party Liability & Defense", desc: "Legal defense fees, settlements, and compliance representations", pct: 60 },
            { name: "Business Interruption Loss", desc: "Reimburses net income loss and operating expenses during downtime", pct: 40 }
        ];

        return categories.map(cat => ({
            name: cat.name,
            desc: cat.desc,
            pct: cat.pct,
            amount: Math.round(limit * (cat.pct / 100))
        }));
    }

    getUnderwriterName(plan: any): string {
        if (!plan) return 'Rajesh Kumar';
        return plan.approvedBy?.fullName || plan.assignedUnderwriter?.fullName || 'Rajesh Kumar';
    }

    getUnderwriterInitials(plan: any): string {
        const name = this.getUnderwriterName(plan);
        return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
    }

    getUnderwriterDate(plan: any): string {
        if (!plan) return '12 Jun 2026';
        const dateStr = plan.approvedAt || plan.createdAt;
        if (!dateStr) return '12 Jun 2026';
        const date = new Date(dateStr);
        const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };
        return date.toLocaleDateString('en-GB', options);
    }

    getUnderwriterNotes(plan: any): string {
        if (!plan) return '';
        return plan.underwriterNotes || 'The applicant presents a medium risk profile. Controls have been reviewed and approved based on current security evidence.';
    }

    getImprovementRoadmap(plan: any) {
        if (!plan || !plan.riskAssessment) return [];
        const ra = plan.riskAssessment;
        const roadmap: any[] = [];
        
        if (!ra.iso27001Certified) {
            roadmap.push({
                icon: 'ti ti-certificate',
                action: 'Obtain ISO 27001 certification',
                saving: 'Save ~₹3,80,000/yr at renewal',
                note: 'Also removes the ISO 27001 exclusion from your policy — expanding your effective coverage.'
            });
        }
        if (!ra.firewallEnabled) {
            roadmap.push({
                icon: 'ti ti-shield',
                action: 'Conduct annual VAPT and upload report',
                saving: 'Save ~₹1,60,000/yr at renewal',
                note: 'VAPT report must be within 12 months of renewal date and cover production systems.'
            });
        }
        if (!ra.hasDataPrivacyOfficer) {
            roadmap.push({
                icon: 'ti ti-user',
                action: 'Appoint a Data Privacy Officer (DPO)',
                saving: 'Removes DPO exclusion + saves ~₹90,000/yr',
                note: 'Required under DPDP Act for companies processing sensitive personal data at this scale.'
            });
        }
        if (!ra.mfaEnabled) {
            roadmap.push({
                icon: 'ti ti-lock',
                action: 'Enforce Multi-Factor Authentication (MFA)',
                saving: 'Save ~₹1,20,000/yr at renewal',
                note: 'Enforce MFA across all corporate accounts and administrative access panels.'
            });
        }
        return roadmap;
    }

    getRiskBandClass(level: string): string {
        if (!level) return 'r-med';
        const lvl = level.toUpperCase();
        if (lvl === 'LOW') return 'r-low';
        if (lvl === 'HIGH') return 'r-high';
        return 'r-med';
    }
    
    getRiskBandLabel(level: string): string {
        if (!level) return 'Medium risk';
        const lvl = level.toUpperCase();
        if (lvl === 'LOW') return 'Low risk';
        if (lvl === 'HIGH') return 'High risk';
        return 'Medium risk';
    }

    getIndustryRisk(plan: any): string {
        const ind = plan?.customer?.industry || 'IT / SaaS';
        const map: { [key: string]: string } = {
            'IT / SaaS': 'IT / SaaS — Moderate',
            'Banking': 'Banking — High',
            'Healthcare': 'Healthcare — High',
            'Retail': 'Retail — Moderate',
            'Manufacturing': 'Manufacturing — Low',
            'Education': 'Education — Moderate'
        };
        return map[ind] || `${ind} — Moderate`;
    }
    
    getIndustryRiskClass(plan: any): string {
        const ind = plan?.customer?.industry || 'IT / SaaS';
        const map: { [key: string]: string } = {
            'IT / SaaS': 'r-med',
            'Banking': 'r-high',
            'Healthcare': 'r-high',
            'Retail': 'r-med',
            'Manufacturing': 'r-low',
            'Education': 'r-med'
        };
        return map[ind] || 'r-med';
    }

    getDataSensitivity(plan: any): string {
        const ind = plan?.customer?.industry || 'IT / SaaS';
        if (ind === 'Banking' || ind === 'Healthcare') {
            return 'High — PII + payment data';
        }
        return 'Moderate — Standard business logs';
    }
    
    getDataSensitivityClass(plan: any): string {
        const ind = plan?.customer?.industry || 'IT / SaaS';
        if (ind === 'Banking' || ind === 'Healthcare') {
            return 'r-high';
        }
        return 'r-med';
    }

    getThirdPartyExposure(plan: any): string {
        const size = plan?.customer?.companySize || 'Medium';
        if (size === 'Large' || size === 'Enterprise') {
            return 'High — 100+ SaaS tools';
        }
        return 'Medium — 50+ SaaS tools';
    }
    
    getThirdPartyExposureClass(plan: any): string {
        const size = plan?.customer?.companySize || 'Medium';
        if (size === 'Large' || size === 'Enterprise') {
            return 'r-high';
        }
        return 'r-med';
    }

    getClaimsHistory(plan: any): string {
        const ra = plan?.riskAssessment;
        if (ra && ra.previousIncidentCount > 0) {
            return `${ra.previousIncidentCount} prior claims`;
        }
        return 'Clean — no prior claims';
    }
    
    getClaimsHistoryClass(plan: any): string {
        const ra = plan?.riskAssessment;
        if (ra && ra.previousIncidentCount > 0) {
            return 'r-high';
        }
        return 'r-low';
    }
}