import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { toSignal, toObservable } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap, tap } from 'rxjs';
import { UnderwriterService } from '../services/underwriter.service';
import { NotificationService } from '../../../core/services/notification.service';


@Component({
  selector: 'app-review-queue',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './review-queue.html',
  styleUrl: './review-queue.css'
})
export class ReviewQueue {

  private service = inject(UnderwriterService);
  private notificationService = inject(NotificationService);

  // -- Refresh counter: incrementing re-triggers the HTTP fetch via toObservable --
  private refreshCounter = signal(0);

  private isLoaded = signal(false);

  // Convert the signal to an Observable → switchMap → fetch → back to signal
  // This is the correct Angular 21 pattern for refreshable HTTP data
  applications = toSignal(
    toObservable(this.refreshCounter).pipe(
      switchMap(() =>
        this.service.getMyAssignedSubscriptions().pipe(
          tap(() => this.isLoaded.set(true)),
          catchError(() => { this.isLoaded.set(true); return of([]); })
        )
      )
    ),
    { initialValue: [] as any[] }
  );

  loading = computed(() => !this.isLoaded());
  selected    = signal<any>(null);
  submitting  = signal<'APPROVED' | 'REJECTED' | null>(null);
  successMessage = signal('');
  isAiLoading    = signal(false);
  isSummarizing  = signal(false);
  docSummaries   = signal<any[]>([]);
  showSummaries  = signal(false);

  // -- Form fields as signals --
  riskScore        = signal<number | null>(null);
  tenureMonths     = signal<number>(12);
  rejectionReason  = signal('');
  underwriterNotes = signal('');
  fixedPremium     = signal<number | null>(null);
  coverageAmount   = signal<number | null>(null);
  policyLimit      = signal<number | null>(null);
  deductible       = signal<number | null>(null);
  exclusions       = signal('');
  aiReasoning      = signal<string[]>([]);

  // Enterprise Extensions Signals
  riskDrivers           = signal<string[]>([]);
  confidenceScore       = signal<number | null>(null);
  evidenceStrength       = signal<string>('Medium');
  coverageJustification = signal<string>('');
  improvementRoadmap   = signal<string[]>([]);
  scenarioComparison   = signal<string[]>([]);
  executiveNarrative   = signal<string>('');

  // Profit Intelligence Signals
  profitMargin = computed(() => {
    const premium = this.fixedPremium() || 0;
    const coverage = this.coverageAmount() || 0;
    if (premium === 0 || coverage === 0) return 0;
    // Expected loss ratio based on risk level
    const lossRatio = this.riskLevel() === 'LOW' ? 0.35 : (this.riskLevel() === 'MEDIUM' ? 0.55 : 0.75);
    const expectedLoss = premium * lossRatio;
    return Math.round(((premium - expectedLoss) / premium) * 100);
  });

  lossRatio = computed(() => {
    switch (this.riskLevel()) {
      case 'LOW': return 35;
      case 'MEDIUM': return 55;
      case 'HIGH': return 75;
      default: return 50;
    }
  });

  profitabilityIndicator = computed(() => {
    const margin = this.profitMargin();
    if (margin >= 50) return { label: 'Excellent', color: 'text-emerald-400', bg: 'bg-emerald-500/20' };
    if (margin >= 35) return { label: 'Good', color: 'text-blue-400', bg: 'bg-blue-500/20' };
    if (margin >= 20) return { label: 'Fair', color: 'text-amber-400', bg: 'bg-amber-500/20' };
    return { label: 'Risky', color: 'text-red-400', bg: 'bg-red-500/20' };
  });

  riskTrend = computed(() => {
    const app = this.selected();
    if (!app?.riskAssessment) return 'stable';
    const incidents = app.riskAssessment.previousIncidentCount || 0;
    if (incidents === 0) return 'improving';
    if (incidents >= 3) return 'worsening';
    return 'stable';
  });

  downloadReport(type: 'evidence-pack' | 'underwriting-report' | 'audit-trail') {
    const app = this.selected();
    if (!app) return;
    let url = `http://localhost:8080/api/reports/subscription/${app.id}/${type}`;
    
    if (type === 'underwriting-report') {
      const params = new URLSearchParams();
      if (this.riskScore() !== null && this.riskScore() !== undefined) {
        params.append('riskScore', this.riskScore()!.toString());
      }
      if (this.fixedPremium() !== null && this.fixedPremium() !== undefined) {
        params.append('premium', this.fixedPremium()!.toString());
      }
      if (this.coverageAmount() !== null && this.coverageAmount() !== undefined) {
        params.append('coverage', this.coverageAmount()!.toString());
      }
      if (this.policyLimit() !== null && this.policyLimit() !== undefined) {
        params.append('limit', this.policyLimit()!.toString());
      }
      if (this.deductible() !== null && this.deductible() !== undefined) {
        params.append('deductible', this.deductible()!.toString());
      }
      if (this.tenureMonths() !== null && this.tenureMonths() !== undefined) {
        params.append('tenure', this.tenureMonths()!.toString());
      }
      if (this.exclusions()) {
        params.append('exclusions', this.exclusions());
      }
      if (this.underwriterNotes()) {
        params.append('notes', this.underwriterNotes());
      }
      url += `?${params.toString()}`;
    }

    fetch(url)
      .then(response => {
        if (!response.ok) throw new Error('Failed to fetch report');
        return response.text();
      })
      .then(markdownText => {
        const marked = (window as any).marked;
        const html2pdf = (window as any).html2pdf;
        
        if (!marked || !html2pdf) {
          console.error('marked or html2pdf library not loaded');
          return;
        }

        const htmlContent = marked.parse(markdownText);
        const element = document.createElement('div');
        element.style.padding = '30px';
        element.style.backgroundColor = '#ffffff';

        // Embed stylesheet and structure for high-fidelity print output
        element.innerHTML = `
          <style>
            .pdf-container {
              font-family: 'Space Grotesk', 'Inter', sans-serif;
              color: #2d3748;
              line-height: 1.6;
            }
            .pdf-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-bottom: 3px solid #800020; /* Hartford Burgundy */
              padding-bottom: 15px;
              margin-bottom: 25px;
            }
            .logo-text {
              color: #002b49; /* Hartford Deep Navy */
              margin: 0;
              font-size: 24px;
              font-weight: 700;
              letter-spacing: 0.5px;
            }
            .tagline {
              color: #800020;
              font-weight: 700;
              font-size: 11px;
              letter-spacing: 1.5px;
              text-transform: uppercase;
            }
            .pdf-container h1 {
              color: #002b49;
              font-size: 20px;
              margin-top: 0;
              margin-bottom: 18px;
              font-weight: 700;
            }
            .pdf-container h2 {
              color: #002b49;
              font-size: 14px;
              margin-top: 22px;
              margin-bottom: 12px;
              font-weight: 600;
              border-bottom: 1px solid #e5e2db;
              padding-bottom: 4px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .pdf-container p {
              margin: 8px 0;
              font-size: 11px;
            }
            .pdf-container ul {
              margin: 8px 0;
              padding-left: 20px;
            }
            .pdf-container li {
              margin: 5px 0;
              font-size: 11px;
            }
            .pdf-container strong {
              color: #002b49;
              font-weight: 600;
            }
            .pdf-container code {
              background-color: #f3f1ed;
              padding: 2px 4px;
              border-radius: 4px;
              font-family: 'JetBrains Mono', monospace;
              font-size: 10px;
              color: #800020;
            }
            .pdf-container table {
              width: 100%;
              border-collapse: collapse;
              margin: 15px 0;
              font-size: 10px;
            }
            .pdf-container th {
              background-color: #002b49;
              color: #ffffff;
              text-align: left;
              padding: 8px 10px;
              font-weight: 600;
              border: 1px solid #002b49;
            }
            .pdf-container td {
              padding: 8px 10px;
              border: 1px solid #e5e2db;
            }
            .pdf-container tr:nth-child(even) {
              background-color: #f9f8f6;
            }
            .pdf-footer {
              margin-top: 35px;
              border-top: 1px solid #e5e2db;
              padding-top: 15px;
              display: flex;
              justify-content: space-between;
              font-size: 9px;
              color: #7c776e;
            }
          </style>
          <div class="pdf-container">
            <div class="pdf-header">
              <h1 class="logo-text">CyberAssure</h1>
              <span class="tagline">Risk Intelligence Report</span>
            </div>
            <div class="pdf-content">
              ${htmlContent}
            </div>
            <div class="pdf-footer">
              <span>© 2026 CyberAssure Private Limited. All Rights Reserved.</span>
              <span>Confidential Underwriting Records</span>
            </div>
          </div>
        `;

        const filename = `CyberAssure_${type.replace(/-/g, '_')}_${app.id}.pdf`;
        const opt = {
          margin:       0.4,
          filename:     filename,
          image:        { type: 'jpeg', quality: 0.98 },
          html2canvas:  { scale: 2, useCORS: true, logging: false },
          jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
        };

        html2pdf().from(element).set(opt).save();
      })
      .catch(error => {
        console.error('Failed to download report:', error);
        this.notificationService.show('Failed to download PDF report. Please try again.', 'error');
      });
  }


  // -- Risk calculation computed signals --
  riskLevel = computed<string>(() => {
    const s = this.riskScore();
    if (s === null) return '—';
    if (s <= 40) return 'LOW';
    if (s <= 70) return 'MEDIUM';
    return 'HIGH';
  });

  riskLevelClass = computed<string>(() => {
    switch (this.riskLevel()) {
      case 'LOW':    return 'text-emerald-400 bg-emerald-500/20 border-emerald-500/40';
      case 'MEDIUM': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/40';
      case 'HIGH':   return 'text-red-400 bg-red-500/20 border-red-500/40';
      default:       return 'text-slate-400 bg-slate-500/20 border-slate-500/40';
    }
  });

  private riskMultiplierValue = computed<number>(() => {
    switch (this.riskLevel()) {
      case 'MEDIUM': return 1.3;
      case 'HIGH':   return 1.7;
      default:       return 1.0;
    }
  });

  private coverageRatioValue = computed<number>(() => {
    switch (this.riskLevel()) {
      case 'MEDIUM': return 0.80;
      case 'HIGH':   return 0.60;
      default:       return 1.0;
    }
  });

  calculatedPremium = computed<number>(() => {
    const sel = this.selected();
    if (!sel || this.riskScore() === null) return 0;
    return Number(sel.policy?.basePremium || 0) * this.riskMultiplierValue() * (this.tenureMonths() / 12);
  });

  calculatedCoverage = computed<number>(() => {
    const sel = this.selected();
    if (!sel || this.riskScore() === null) return 0;
    return Number(sel.policy?.coverageLimit || 0) * this.coverageRatioValue();
  });

  // -- Actions --
  openReview(app: any) {
    this.selected.set(app);
    this.riskScore.set(null);
    this.tenureMonths.set(app.policy?.durationMonths || 12);
    this.rejectionReason.set('');
    this.underwriterNotes.set('');
    
    // Pre-populate premium and coverage from policy defaults to provide a starting point
    const premium = Number(app.policy?.basePremium || 0);
    const coverage = Number(app.policy?.coverageLimit || 0);
    
    this.fixedPremium.set(premium);
    this.coverageAmount.set(coverage);
    this.policyLimit.set(Math.round(coverage * 0.8));
    this.deductible.set(Math.round(premium * 0.05));
    
    this.exclusions.set('Standard policy exclusions apply.');
    this.aiReasoning.set([]);

    // Clear extended fields
    this.riskDrivers.set([]);
    this.confidenceScore.set(null);
    this.evidenceStrength.set('Medium');
    this.coverageJustification.set('');
    this.improvementRoadmap.set([]);
    this.scenarioComparison.set([]);
    this.executiveNarrative.set('');

    // Auto-load or trigger AI document summarization
    if (app.aiDocSummaries) {
      try {
        const cached = JSON.parse(app.aiDocSummaries);
        this.docSummaries.set(cached);
        this.showSummaries.set(true);
      } catch (e) {
        console.error('Failed to parse cached summaries', e);
        this.summarizeDocuments();
      }
    } else {
      this.summarizeDocuments();
    }
  }

  closeReview() { this.selected.set(null); }

  generateAiSuggestion() {
    const app = this.selected();
    if (!app) return;
    this.isAiLoading.set(true);
    this.service.copilotAnalyze(app.id).subscribe({
      next: (res: any) => {
        this.isAiLoading.set(false);
        if (res.riskScore != null)      this.riskScore.set(res.riskScore);
        if (res.suggestedPremium != null) this.fixedPremium.set(Math.round(res.suggestedPremium));
        if (res.coverageAmount != null)  this.coverageAmount.set(Math.round(res.coverageAmount));
        if (res.policyLimit != null)     this.policyLimit.set(Math.round(res.policyLimit));
        if (res.deductible != null)      this.deductible.set(Math.round(res.deductible));
        if (res.tenureMonths != null)    this.tenureMonths.set(res.tenureMonths);
        if (res.exclusions)              this.exclusions.set(res.exclusions);
        if (res.underwriterNotes)        this.underwriterNotes.set(res.underwriterNotes);
        if (res.reasoning)               this.aiReasoning.set(res.reasoning);
        
        // Map new enterprise signals
        if (res.riskDrivers)             this.riskDrivers.set(res.riskDrivers);
        if (res.confidenceScore != null) this.confidenceScore.set(res.confidenceScore);
        if (res.evidenceStrength)        this.evidenceStrength.set(res.evidenceStrength);
        if (res.coverageJustification)   this.coverageJustification.set(res.coverageJustification);
        if (res.improvementRoadmap)      this.improvementRoadmap.set(res.improvementRoadmap);
        if (res.scenarioComparison)      this.scenarioComparison.set(res.scenarioComparison);
        if (res.executiveNarrative)      this.executiveNarrative.set(res.executiveNarrative);

        this.notificationService.showSuccess('✨ AI Copilot analysis applied! Review and adjust before approving.');
      },
      error: () => {
        this.isAiLoading.set(false);
        this.notificationService.showError('AI Copilot analysis failed. Please try again or review manually.');
      }
    });
  }

  onRiskScoreChange() {
    const sel = this.selected();
    if (!sel || this.riskScore() === null) return;

    const base   = Number(sel.policy?.basePremium || 0);
    const maxCov = Number(sel.policy?.coverageLimit || 0);
    const level  = this.riskLevel();
    const tenure = this.tenureMonths();

    const mult    = level === 'MEDIUM' ? 1.3 : level === 'HIGH' ? 1.7 : 1.0;
    const premium = Math.round(base * mult * (tenure / 12));
    this.fixedPremium.set(premium);

    const ratio = level === 'MEDIUM' ? 0.8 : level === 'HIGH' ? 0.6 : 1.0;
    const cov   = Math.round(maxCov * ratio);
    this.coverageAmount.set(cov);
    this.policyLimit.set(Math.round(cov * 0.8));

    const dedRatio = level === 'MEDIUM' ? 0.10 : level === 'HIGH' ? 0.15 : 0.05;
    this.deductible.set(Math.round(premium * dedRatio));

    let exc = 'Standard policy exclusions apply.';
    if (level === 'HIGH') exc = 'Standard exclusions apply. PLUS: Social Engineering Fraud, Ransomware Payments (unless strictly authorized), and Cryptojacking are EXCLUDED.';
    else if (level === 'MEDIUM') exc = 'Standard exclusions apply. Note: Coverage for Social Engineering is limited.';
    this.exclusions.set(exc);
  }

  quickApprove() {
    const app = this.selected();
    if (!app) return;
    
    // Default low-risk score of 20 to speed up review
    this.riskScore.set(20);
    this.onRiskScoreChange();
    this.underwriterNotes.set('Authorized via Quick Actions (Automated Low-Risk Workflow).');
    
    this.submitDecision('APPROVED');
  }

  submitDecision(decision: 'APPROVED' | 'REJECTED') {
    const score = this.riskScore();
    if (score === null || score < 0 || score > 100) { this.notificationService.showWarning('Please enter a valid Risk Score (0–100).'); return; }
    if (decision === 'REJECTED' && !this.rejectionReason().trim()) { this.notificationService.showWarning('Please enter a rejection reason.'); return; }

    this.submitting.set(decision);
    const selId = this.selected()?.id;

    const body = {
      decision, riskScore: score, tenureMonths: this.tenureMonths(),
      fixedPremium: this.fixedPremium(), coverageAmount: this.coverageAmount(),
      policyLimit: this.policyLimit(), deductible: this.deductible(),
      exclusions: this.exclusions(), underwriterNotes: this.underwriterNotes(),
      rejectionReason: this.rejectionReason() || null
    };

    this.service.reviewSubscription(selId, body).subscribe({
      next: () => {
        this.submitting.set(null);
        this.successMessage.set(decision === 'APPROVED'
          ? `Application CA-${selId} approved successfully.`
          : `Application CA-${selId} rejected.`);
        this.closeReview();
        // Increment counter → toObservable emits → switchMap re-fetches → signal updates
        this.refreshCounter.update(v => v + 1);
        setTimeout(() => this.successMessage.set(''), 4000);
      },
      error: (err: any) => {
        this.submitting.set(null);
        this.notificationService.showError('Error: ' + (err?.error?.message || err?.message || 'Submission failed'));
      }
    });
  }

  getProofDocuments(app: any): Array<{ name: string; url: string; icon: string }> {
    const paths: string = app?.riskAssessment?.proofDocumentPaths;
    if (!paths) return [];
    return paths.split(',').filter(p => p.trim()).map(p => {
      const trimmed = p.trim().replace(/\\/g, '/');
      const parts = trimmed.split('/');
      const filename = parts[parts.length - 1];
      const userId = parts[parts.length - 2];
      return { name: filename.replace(/^\d+_/, ''), url: `http://localhost:8080/api/v1/files/proof/${userId}/${filename}`, icon: this.getFileIcon(filename) };
    });
  }

  getFileIcon(filename: string): string {
    const lower = filename.toLowerCase();
    if (lower.endsWith('.pdf')) return 'PDF';
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png')) return 'IMG';
    if (lower.endsWith('.doc') || lower.endsWith('.docx')) return 'DOC';
    return 'FILE';
  }

  viewDocument(url: string) {
    this.service.downloadProof(url).subscribe({
      next: (blob) => {
        let type = 'application/octet-stream';
        if (url.toLowerCase().endsWith('.pdf')) type = 'application/pdf';
        else if (url.toLowerCase().endsWith('.jpg') || url.toLowerCase().endsWith('.jpeg')) type = 'image/jpeg';
        else if (url.toLowerCase().endsWith('.png')) type = 'image/png';
        window.open(window.URL.createObjectURL(new Blob([blob], { type })), '_blank');
      },
      error: () => this.notificationService.showError('Could not open document. Please check network or file permissions.')
    });
  }

  statusClass(status: string) {
    return {
      'bg-yellow-500/20 text-yellow-300 border border-yellow-500/40': status === 'PENDING',
      'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40': status === 'APPROVED',
      'bg-red-500/20 text-red-300 border border-red-500/40': status === 'REJECTED',
    };
  }

  formatCurrency(val: number): string {
    if (!val) return '₹0';
    return '₹' + val.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }
  summarizeDocuments() {
    const app = this.selected();
    if (!app) return;
    this.isSummarizing.set(true);
    this.showSummaries.set(true);
    this.docSummaries.set([]);
    this.service.summarizeDocs(app.id).subscribe({
      next: (results: any[]) => {
        this.isSummarizing.set(false);
        this.docSummaries.set(results);
        this.notificationService.showSuccess('AI document summaries generated successfully.');
      },
      error: () => {
        this.isSummarizing.set(false);
        this.notificationService.showError('Failed to summarize documents. Please try again.');
      }
    });
  }
}