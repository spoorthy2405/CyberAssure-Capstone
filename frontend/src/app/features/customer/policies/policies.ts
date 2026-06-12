import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, NavigationEnd } from '@angular/router';
import { CustomerService } from '../services/customer.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, filter, startWith, switchMap, tap } from 'rxjs/operators';
import { of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-policies',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './policies.html'
})
export class Policies {
  private service = inject(CustomerService);
  private router = inject(Router);
  private notificationService = inject(NotificationService);

  // Trigger data fetch on navigation for fresh data without caching bugs
  private refresh$ = this.router.events.pipe(
    filter(event => event instanceof NavigationEnd),
    startWith(null)
  );

  getSectorMeta(sector: string) {
    const defaultMeta = { border: 'hover:border-blue-500/50', bg: 'bg-blue-500/10', text: 'text-blue-400', icon: '🛡️', shadow: 'hover:shadow-[0_0_30px_rgba(59,130,246,0.15)]' };
    const mappings: { [key: string]: typeof defaultMeta } = {
      'IT / SaaS': { border: 'hover:border-blue-500/50', bg: 'bg-blue-500/10', text: 'text-blue-400', icon: '💻', shadow: 'hover:shadow-[0_0_30px_rgba(59,130,246,0.15)]' },
      'Banking': { border: 'hover:border-amber-500/50', bg: 'bg-amber-500/10', text: 'text-amber-400', icon: '🏦', shadow: 'hover:shadow-[0_0_30px_rgba(245,158,11,0.15)]' },
      'Healthcare': { border: 'hover:border-emerald-500/50', bg: 'bg-emerald-500/10', text: 'text-emerald-400', icon: '🏥', shadow: 'hover:shadow-[0_0_30px_rgba(16,185,129,0.15)]' },
      'Retail': { border: 'hover:border-pink-500/50', bg: 'bg-pink-500/10', text: 'text-pink-400', icon: '🛍️', shadow: 'hover:shadow-[0_0_30px_rgba(236,72,153,0.15)]' },
      'Manufacturing': { border: 'hover:border-purple-500/50', bg: 'bg-purple-500/10', text: 'text-purple-400', icon: '⚙️', shadow: 'hover:shadow-[0_0_30px_rgba(168,85,247,0.15)]' },
      'Education': { border: 'hover:border-indigo-500/50', bg: 'bg-indigo-500/10', text: 'text-indigo-400', icon: '🎓', shadow: 'hover:shadow-[0_0_30px_rgba(99,102,241,0.15)]' }
    };
    return mappings[sector] || defaultMeta;
  }

  getPolicyTier(coverageLimit: number) {
    if (coverageLimit <= 5000000) {
      return { label: 'Essential', class: 'bg-slate-700/50 text-slate-300 border-slate-600' };
    } else if (coverageLimit <= 20000000) {
      return { label: 'Professional', class: 'bg-blue-900/40 text-blue-300 border-blue-500/30' };
    } else {
      return { label: 'Enterprise', class: 'bg-purple-900/40 text-purple-300 border-purple-500/30' };
    }
  }

  loadingPage = signal(true);

  // Signal for policies list
  policies = toSignal(
    this.refresh$.pipe(
      tap(() => this.loadingPage.set(true)),
      switchMap(() => this.service.getRecommendedPolicies().pipe(
        catchError((err) => {
          console.error('Error fetching policies:', err);
          return of([]);
        })
      )),
      tap(() => this.loadingPage.set(false))
    ),
    { initialValue: [] as any[] }
  );

  // Modal State Signals
  selectedPolicy = signal<any>(null);
  showModal = signal(false);
  loadingSubmit = signal(false);
  modalStep = signal<'details' | 'questionnaire'>('details');

  goToQuestionnaire() {
    this.modalStep.set('questionnaire');
  }

  backToDetails() {
    this.modalStep.set('details');
  }

  getRichPolicyDetails(policyName: string, coverageLimit: number) {
    const defaultDetails = {
      aiTip: "By completing the security controls questionnaire and uploading verifying evidence, you can lower your risk level and reduce your starting premium.",
      coverageHeads: [
        { title: "Direct Incident Recovery", limit: `₹${(coverageLimit * 0.5 / 100000).toFixed(0)}L`, description: "Covers immediate digital forensics, database recovery, and ransomware response coordination." },
        { title: "Third-party Liability & Defense", limit: `₹${(coverageLimit * 0.35 / 100000).toFixed(0)}L`, description: "Covers legal defense fees, settlements, and compliance penalty representations." },
        { title: "Business Interruption Loss", limit: `₹${(coverageLimit * 0.15 / 100000).toFixed(0)}L`, description: "Reimburses net income loss and operating expenses during critical systems downtime." }
      ],
      targetAudience: [
        "Companies holding sensitive client records or hosting active web applications.",
        "Organizations seeking protection against business disruptions and cyber extortion."
      ],
      exclusions: [
        "Incidents arising from intentional acts, executive fraud, or criminal operations.",
        "Losses due to infrastructure failures or telecom downtime outside of direct cloud hosts.",
        "Vulnerabilities reported publicly for over 90 days that remained unpatched."
      ],
      claimProcess: [
        { label: "1. Incident Logging", desc: "Report details to our incident response center within 24 hours of discovery." },
        { label: "2. Evidence Pack", desc: "Submit server firewall logs, security architecture diagrams, and forensic reports." },
        { label: "3. Fast Verification", desc: "Underwriting engineering validates system logs and SLA impacts within 5 business days." },
        { label: "4. Settlement", desc: "Approved claim disbursements are paid to vendor or legal partners within 14 business days." }
      ]
    };

    const database: { [key: string]: typeof defaultDetails } = {
      "Software Liability Protection": {
        aiTip: "Ticking security controls like Multi-Factor Authentication (MFA) and uploading ISO 27001 proof files reduces risk rating, bringing down Software Liability premium by up to 22%.",
        coverageHeads: [
          { title: "Client Data Breach Protection", limit: "₹2000L", description: "Covers forensic IT audit costs, public notification letters, and corporate identity support when client data is compromised due to a software error." },
          { title: "Legal Claims & Defense Costs", limit: "₹1500L", description: "Covers attorney fees, court filing costs, and civil settlements if a client files a lawsuit for contract breaches or professional negligence." },
          { title: "System Failure & Restoration", limit: "₹500L", description: "Covers direct developer expenses and server rebuilding costs needed to restore your own networks to pre-incident state." }
        ],
        targetAudience: [
          "SaaS vendors hosting enterprise customer databases and core workflows.",
          "Custom software houses developing client-facing web integrations.",
          "IT consultants providing managed software architecture services."
        ],
        exclusions: [
          "Outages caused by public zero-days left unpatched for >90 days after security advisory.",
          "Deliberate breach of SLA contracts or fraud committed by company executives.",
          "Failures in local desktop environments not covered by standard hosting scopes."
        ],
        claimProcess: [
          { label: "1. Log Incident", desc: "Submit standard claim form on our portal within 24 hours of outage detection." },
          { label: "2. Verify SLA", desc: "Provide client contract SLAs, outage notifications, and server error logs." },
          { label: "3. Review & Validate", desc: "Our underwriters audit software configuration logs within 5 business days." },
          { label: "4. Claim Payout", desc: "Settlements for client SLA breaches are disbursed within 14 business days." }
        ]
      },
      "Cloud Service Interruption Plan": {
        aiTip: "By maintaining regular offsite backup schedules and implementing automated multi-region server failovers, you unlock a 15% discount on Cloud Service Interruption coverage.",
        coverageHeads: [
          { title: "SLA Breach Compensation", limit: "₹2500L", description: "Covers direct financial refunds and service credits due to clients for cloud outages violating contractual uptime guarantees." },
          { title: "Cloud Provider Dispute Costs", limit: "₹1000L", description: "Covers legal and mediation fees required to pursue damages from cloud infrastructure hosts (AWS, GCP, Azure) for network failure." },
          { title: "Data Loss & Business Recovery", limit: "₹1500L", description: "Reimburses costs for database backup reconstruction, cloud database configuration, and lost operational revenue during cloud outage." }
        ],
        targetAudience: [
          "Web-native companies running mission-critical workflows entirely in public clouds.",
          "E-commerce services and multi-tenant platforms where downtime stops transactions.",
          "Fintech APIs and banking applications relying on sub-second cloud service response."
        ],
        exclusions: [
          "Scheduled maintenance windows announced by the cloud provider >48 hours in advance.",
          "Service termination due to unpaid cloud invoices or subscription billing disputes.",
          "Local internet service provider (ISP) failures outside of the primary cloud provider's network."
        ],
        claimProcess: [
          { label: "1. Downtime Alert", desc: "Open a ticket on CyberAssure within 12 hours of cloud outage beginning." },
          { label: "2. Provide Provider Logs", desc: "Upload AWS/Azure/GCP status logs, system alert graphs, and client complaints." },
          { label: "3. Root Cause Analysis", desc: "Our engineers review cloud vendor's post-mortem analysis report." },
          { label: "4. Rapid Payout", desc: "Uptime compensation claims are processed and settled within 7 business days." }
        ]
      },
      "Code Vulnerability Defense": {
        aiTip: "Set up data encryption at rest/in transit and run weekly automated static code analysis (SAST) to lower your premium rate by 20%.",
        coverageHeads: [
          { title: "Zero-day Exploit Recovery", limit: "₹2000L", description: "Covers emergency security team fees, network containment, and system cleanup when an active zero-day vulnerability is exploited." },
          { title: "Patch Deployment Costs", limit: "₹800L", description: "Covers developer overtime, contractor costs, and testing pipeline hours to write and deploy hotfixes to customer servers." },
          { title: "Client Notification & Identity Monitoring", limit: "₹700L", description: "Covers communication mailers, public disclosure campaigns, and credit monitoring services for affected individuals." }
        ],
        targetAudience: [
          "Software firms distributing code libraries, packages, or desktop applications.",
          "API providers whose integrations are embedded directly in third-party software.",
          "Open source developers managing corporate enterprise distributions."
        ],
        exclusions: [
          "Exploitation of deprecated libraries (e.g. Log4j v1) where advisories were published >30 days ago.",
          "Vulnerabilities introduced intentionally by company programmers or insiders."
        ],
        claimProcess: [
          { label: "1. Hotfix Alert", desc: "Report the exploit and the vulnerability disclosure within 24 hours." },
          { label: "2. Audit Log Upload", desc: "Provide git repository logs, code audit history, and server access logs." },
          { label: "3. Code Verification", desc: "AI audit systems analyze the patch commits to verify the vulnerability scope." },
          { label: "4. Reimbursement", desc: "Emergency repair and response expenses are paid back within 10 business days." }
        ]
      },
      "Managed Service Provider Shield": {
        aiTip: "Strictly enforce Multi-Factor Authentication (MFA) across all Remote Monitoring & Management (RMM) consoles (like ConnectWise or NinjaRMM) to save up to 25% on premiums.",
        coverageHeads: [
          { title: "Multi-tenant Breach Liability", limit: "₹3000L", description: "Covers liability damages and compliance fines if hackers infiltrate your central administration panel and compromise downstream client networks." },
          { title: "Remote Access Hacking Coverage", limit: "₹1500L", description: "Covers emergency ransom negotiations, incident handler fees, and data reconstruction if remote management credentials are stolen." },
          { title: "Client Indemnity Support", limit: "₹1500L", description: "Covers direct financial compensation claims from your customers for downtime and data losses originating from your MSP infrastructure." }
        ],
        targetAudience: [
          "Managed Service Providers (MSPs) using RMM/PSA tools like NinjaRMM, ConnectWise, N-able, or Kaseya.",
          "IT Support organizations with administrative access to third-party Active Directory networks.",
          "Managed Security Service Providers (MSSPs) handling firewall and endpoint security configurations."
        ],
        exclusions: [
          "Security incidents occurring on systems where MFA was disabled for administrative credentials.",
          "Indemnity claims for client contracts not containing our standard limit of liability clauses."
        ],
        claimProcess: [
          { label: "1. 24/7 Hotline", desc: "Call the MSP emergency desk within 6 hours of discovering client infection." },
          { label: "2. RMM Logs Pack", desc: "Provide central console audit trails, host session logs, and malware samples." },
          { label: "3. Active Containment", desc: "CyberAssure assigns a response vendor within 4 hours to contain the breach." },
          { label: "4. Settlement", desc: "Client liability compensation claims are resolved and paid within 14 business days." }
        ]
      },
      "AI / Machine Learning Security": {
        aiTip: "Secure model endpoints against malicious inputs and establish automated training dataset drift audits to get a 18% premium discount.",
        coverageHeads: [
          { title: "Model Theft & IP Protection", limit: "₹3500L", description: "Covers corporate losses, brand rehabilitation, and litigation costs when proprietary neural network weights or LLM codebases are exfiltrated." },
          { title: "Data Poisoning Recovery", limit: "₹2500L", description: "Covers the data cleaning costs, pipeline auditing, and server retraining compute costs to restore model accuracy after a poisoning attack." },
          { title: "Algorithmic Bias Defense", limit: "₹2000L", description: "Covers legal defense costs and regulatory fines if an automated model decision leads to compliance litigation (e.g. credit/insurance bias)." }
        ],
        targetAudience: [
          "AI startups deploying custom models or API services (e.g., fine-tuned LLMs, generative image assets).",
          "Fintech enterprises utilizing automated machine learning models for underwriting or fraud prediction.",
          "Healthcare providers using AI algorithms for medical diagnosis and database processing."
        ],
        exclusions: [
          "Market value decline due to poor performance of standard commercial models (commercial failure).",
          "Unmodified open-source baseline models downloaded from third-party hubs (e.g., vanilla llama-3)."
        ],
        claimProcess: [
          { label: "1. Threat Logged", desc: "Report training pipeline compromises or weights leaks within 48 hours of detection." },
          { label: "2. Evidence Pack", desc: "Submit model version metadata, training pipeline access credentials, and data logs." },
          { label: "3. ML Forensics", desc: "Expert ML engineers analyze data drift and model poisoning impact." },
          { label: "4. Retraining Payout", desc: "Rebuild and compute costs are finalized and reimbursed within 21 business days." }
        ]
      }
    };

    return database[policyName] || defaultDetails;
  }

  // Risk Assessment Form Signal // store form inputs
  riskForm = signal({
    firewallEnabled: false,
    encryptionEnabled: false,
    backupAvailable: false,
    mfaEnabled: false,
    iso27001Certified: false,
    hasDataPrivacyOfficer: false,
    previousIncidentCount: 0,
    employeeCount: 50,
    annualRevenue: 5000000
  });

  // Individual proof documents for each control
  controlProofs = signal<{ [key: string]: File }>({});

  // Simulated Risk Assessment outputs
  simulatedScore = signal<number>(100);
  simulatedLevel = signal<string>('HIGH');
  simulatedPremium = signal<number>(0);
  isAnalyzing = signal<boolean>(false);
  analyzed = signal<boolean>(false);
  simulatedSavings = signal<number>(0);

  calculateSimulatedRisk() {
    this.isAnalyzing.set(true);
    
    const form = this.riskForm();
    const basePremium = this.selectedPolicy()?.basePremium || 300000;

    // Call backend AI risk engine for real analysis
    this.service.previewRisk(form).subscribe({
      next: (res: any) => {
        const score = res.riskScore ?? 50;
        const level = res.riskLevel ?? 'MEDIUM';
        const premium = res.estimatedPremium ?? basePremium;
        const savings = res.savings ?? 0;

        this.simulatedScore.set(score);
        this.simulatedLevel.set(level);
        this.simulatedPremium.set(premium > 50000 ? premium : 50000);
        this.simulatedSavings.set(savings);
        
        this.isAnalyzing.set(false);
        this.analyzed.set(true);
        
        this.notificationService.showSuccess(
          res.aiPowered 
            ? "🤖 AI Risk Engine analysis complete! Adjust controls to optimize premium rates."
            : "Risk analysis completed. Adjust controls to optimize premium rates."
        );
      },
      error: () => {
        // Client-side fallback if backend AI is unavailable
        this.clientSideFallbackRisk(form, basePremium);
      }
    });
  }

  private clientSideFallbackRisk(form: any, basePremium: number) {
    let score = 100;
    let savings = 0;
    
    if (form.firewallEnabled) { score -= 15; savings += basePremium * 0.08; }
    if (form.encryptionEnabled) { score -= 15; savings += basePremium * 0.08; }
    if (form.backupAvailable) { score -= 15; savings += basePremium * 0.08; }
    if (form.mfaEnabled) { score -= 20; savings += basePremium * 0.12; }
    if (form.iso27001Certified) { score -= 15; savings += basePremium * 0.10; }
    if (form.hasDataPrivacyOfficer) { score -= 10; savings += basePremium * 0.05; }
    
    score += (form.previousIncidentCount || 0) * 15;
    if (score < 15) score = 15;
    if (score > 100) score = 100;
    
    let level = 'LOW';
    let multiplier = 1.0;
    if (score > 65) { level = 'HIGH'; multiplier = 1.7; }
    else if (score > 35) { level = 'MEDIUM'; multiplier = 1.3; }
    
    const suggestedPremium = Math.round(basePremium * multiplier - savings);
    
    this.simulatedScore.set(score);
    this.simulatedLevel.set(level);
    this.simulatedPremium.set(suggestedPremium > 50000 ? suggestedPremium : 50000);
    this.simulatedSavings.set(Math.round(savings));
    
    this.isAnalyzing.set(false);
    this.analyzed.set(true);
    
    this.notificationService.showSuccess("Risk analysis completed (offline mode). Adjust controls to optimize premium rates.");
  }

  // Additional proof document files
  proofFiles = signal<File[]>([]);

  openApplication(policy: any) {
    this.selectedPolicy.set(policy);
    this.modalStep.set('details');
    this.showModal.set(true);
    this.proofFiles.set([]);
    this.controlProofs.set({});
    this.analyzed.set(false);
    this.simulatedScore.set(100);
    this.simulatedLevel.set('HIGH');
    this.simulatedSavings.set(0);
    this.riskForm.set({
      firewallEnabled: false,
      encryptionEnabled: false,
      backupAvailable: false,
      mfaEnabled: false,
      iso27001Certified: false,
      hasDataPrivacyOfficer: false,
      previousIncidentCount: 0,
      employeeCount: 50,
      annualRevenue: 5000000
    });
  }

  closeModal() {
    this.showModal.set(false);
    this.selectedPolicy.set(null);
    this.proofFiles.set([]);
    this.controlProofs.set({});
  }

  onControlFileSelect(event: any, controlKey: string) {
    const file = event.target.files[0];
    if (file) {
      this.controlProofs.update(curr => ({ ...curr, [controlKey]: file }));
    }
    //addscontrol-specific file i.e only selected files
  }

  onFileSelect(event: any) {
    const files = event.target.files;
    if (files) {
      const newFiles = [...this.proofFiles()];
      for (let i = 0; i < files.length; i++) {
        newFiles.push(files[i]);
      }
      this.proofFiles.set(newFiles);
    }
    // adds multiple files
    event.target.value = '';
  }

  removeFile(index: number) {
    this.proofFiles.update(curr => {
      const copy = [...curr];
      copy.splice(index, 1);
      return copy;
    });
  }

  updateRiskForm(field: string, value: any) {
    this.riskForm.update(curr => ({ ...curr, [field]: value }));
  }

  submitApplication() {
    const policy = this.selectedPolicy();
    const form = this.riskForm();
    const controls = this.controlProofs();
    const additionalFiles = this.proofFiles();

    if (!policy) return;

    const missingProofs = [];
    if (form.firewallEnabled && !controls['firewall']) missingProofs.push('Active Firewall');
    if (form.encryptionEnabled && !controls['encryption']) missingProofs.push('Data Encryption');
    if (form.backupAvailable && !controls['backup']) missingProofs.push('Regular Backups');
    if (form.mfaEnabled && !controls['mfa']) missingProofs.push('Multi-Factor Auth');
    if (form.iso27001Certified && !controls['iso27001']) missingProofs.push('ISO 27001 Certified');
    if (form.hasDataPrivacyOfficer && !controls['dpo']) missingProofs.push('Dedicated DPO');

    if (missingProofs.length > 0) {
      this.notificationService.showWarning(`Please upload proof documents for the following enabled controls:\n- ${missingProofs.join('\n- ')}`);
      return;
    }

    if (!form.employeeCount || !form.annualRevenue) {
      this.notificationService.showWarning("Please fill in Employee Count and Annual Revenue.");
      return;
    }

    this.loadingSubmit.set(true);

    const payload = {
      policyId: policy.id,
      ...form
    };

    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(payload)], { type: 'application/json' }));

    for (const [key, file] of Object.entries(controls)) {
      if (file) {
        formData.append('proofFiles', file, `${key.toUpperCase()}_PROOF_${file.name}`);
      }
    }

    for (const file of additionalFiles) {
      formData.append('proofFiles', file, `ADDITIONAL_${file.name}`);
    }

    this.service.applyForPolicy(formData).subscribe({
      next: (res: any) => {
        this.loadingSubmit.set(false);
        this.closeModal();
        this.router.navigate(['/customer/subscriptions']);
      },
      error: (err: any) => {
        this.loadingSubmit.set(false);
        this.notificationService.showError("Failed to apply: " + (err.error?.message || err.error || err.message));
      }
    });
  }
}
