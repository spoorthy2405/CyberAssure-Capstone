import { Component, OnInit, inject } from '@angular/core';

import { RouterModule, Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
    selector: 'app-register',
    imports: [RouterModule, ReactiveFormsModule],
    templateUrl: './register.html',
    styleUrl: './register.css'
})
export class Register implements OnInit {
    registerForm!: FormGroup;

    loading = false;
    errorMsg = '';
    successMsg = '';
    showPassword = false;
    showConfirm = false;

    // 6 primary insurance sectors aligned with policy catalog
    industries = [
        'IT / SaaS',
        'Banking',
        'Healthcare',
        'Retail',
        'Manufacturing',
        'Education'
    ];

    companySizes = [
        '1–10 employees',
        '11–50 employees',
        '51–200 employees',
        '201–1000 employees',
        '1000+ employees'
    ];

    annualRevenues = [
        'Pre-revenue',
        'Under ₹1 Crore',
        '₹1 Crore - ₹10 Crore',
        '₹10 Crore - ₹50 Crore',
        '₹50 Crore - ₹250 Crore',
        'Over ₹250 Crore'
    ];

    private fb = inject(FormBuilder);
    private http = inject(HttpClient);
    private router = inject(Router);

    ngOnInit(): void {
        this.registerForm = this.fb.group({
            fullName: ['', [Validators.required]],
            email: ['', [Validators.required, Validators.email]],
            phoneNumber: ['', [Validators.required, Validators.pattern('^[+0-9\\s-]{10,15}$')]],
            companyName: ['', [Validators.required]],
            registrationNumber: ['', [Validators.required]],
            companyAddress: ['', [Validators.required]],
            companyWebsite: [''],
            annualRevenue: ['', [Validators.required]],
            industry: ['', [Validators.required]],
            companySize: ['', [Validators.required]],
            password: ['', [Validators.required, Validators.minLength(8)]],
            confirmPassword: ['', [Validators.required]],
            agreeTerms: [false, Validators.requiredTrue],
            agreeData: [false, Validators.requiredTrue]
        }, { validators: this.passwordMatchValidator });
    }

    isAutofilling = false;
    autofillSuccess = false;
    detectedNicCode = '';
    detectedNicDesc = '';

    // NIC Code mappings for 6 sectors
    private sectorNicMap: { [key: string]: { code: string; desc: string } } = {
        'IT / SaaS': { code: 'NIC 62', desc: 'Computer Programming, Consultancy & Related Activities' },
        'Banking': { code: 'NIC 64', desc: 'Financial Service Activities, Except Insurance & Pension' },
        'Healthcare': { code: 'NIC 86', desc: 'Human Health Activities' },
        'Retail': { code: 'NIC 47', desc: 'Retail Trade, Except Motor Vehicles & Motorcycles' },
        'Manufacturing': { code: 'NIC 28', desc: 'Manufacture of Machinery & Equipment' },
        'Education': { code: 'NIC 85', desc: 'Education Activities' }
    };

    checkGstin() {
        const regNo = this.registerForm.get('registrationNumber')?.value;
        if (!regNo || regNo.length < 5) return;
        
        this.isAutofilling = true;
        this.autofillSuccess = false;
        this.detectedNicCode = '';
        this.detectedNicDesc = '';
        
        setTimeout(() => {
            this.isAutofilling = false;
            this.autofillSuccess = true;
            
            // Simulating Indian GSTIN / MCA / NIC database parsing logic for all 6 sectors
            let simulatedName = "Nexora Technologies Private Limited";
            let simulatedAddress = "Plot 42, Cyber Gateway, Hitec City, Hyderabad, Telangana - 500081";
            let simulatedWebsite = "https://nexoratech.com";
            let simulatedIndustry = "IT / SaaS";
            let simulatedRevenue = "₹10 Crore - ₹50 Crore";
            let simulatedSize = "51–200 employees";

            const lower = regNo.toLowerCase();

            if (lower.includes('bank') || lower.includes('bfsi') || lower.includes('fin')) {
                simulatedName = "Imperial Trust Mutual Finance Corp";
                simulatedAddress = "Nariman Point, Marine Drive, Mumbai, Maharashtra - 400021";
                simulatedWebsite = "https://imperialtrust.co.in";
                simulatedIndustry = "Banking";
                simulatedRevenue = "₹50 Crore - ₹250 Crore";
                simulatedSize = "1000+ employees";
            } else if (lower.includes('health') || lower.includes('med') || lower.includes('hosp')) {
                simulatedName = "Apollo BioLabs Specialty Hospital";
                simulatedAddress = "Bannerghatta Main Road, Bengaluru, Karnataka - 560076";
                simulatedWebsite = "https://apollobiolabs.org";
                simulatedIndustry = "Healthcare";
                simulatedRevenue = "₹50 Crore - ₹250 Crore";
                simulatedSize = "201–1000 employees";
            } else if (lower.includes('retail') || lower.includes('shop') || lower.includes('ecom')) {
                simulatedName = "ShopSphere India Retail Pvt. Ltd.";
                simulatedAddress = "Connaught Place, Block F, New Delhi - 110001";
                simulatedWebsite = "https://shopsphere.in";
                simulatedIndustry = "Retail";
                simulatedRevenue = "₹10 Crore - ₹50 Crore";
                simulatedSize = "201–1000 employees";
            } else if (lower.includes('mfg') || lower.includes('manuf') || lower.includes('prod')) {
                simulatedName = "Vistara Heavy Industries Ltd.";
                simulatedAddress = "MIDC Industrial Area, Pune, Maharashtra - 411018";
                simulatedWebsite = "https://vistaraheavy.com";
                simulatedIndustry = "Manufacturing";
                simulatedRevenue = "Over ₹250 Crore";
                simulatedSize = "1000+ employees";
            } else if (lower.includes('edu') || lower.includes('univ') || lower.includes('school')) {
                simulatedName = "Vedanta Academy of Sciences & Technology";
                simulatedAddress = "Electronic City Phase II, Bengaluru, Karnataka - 560100";
                simulatedWebsite = "https://vedantaacademy.edu.in";
                simulatedIndustry = "Education";
                simulatedRevenue = "₹1 Crore - ₹10 Crore";
                simulatedSize = "51–200 employees";
            }

            // Set NIC code based on detected industry
            const nicInfo = this.sectorNicMap[simulatedIndustry];
            if (nicInfo) {
                this.detectedNicCode = nicInfo.code;
                this.detectedNicDesc = nicInfo.desc;
            }
            
            this.registerForm.patchValue({
                companyName: simulatedName,
                companyAddress: simulatedAddress,
                companyWebsite: simulatedWebsite,
                industry: simulatedIndustry,
                annualRevenue: simulatedRevenue,
                companySize: simulatedSize
            });
        }, 1200);
    }

    passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
        const password = control.get('password')?.value;
        const confirm = control.get('confirmPassword')?.value;
        return password === confirm ? null : { passwordMismatch: true };
    }

    get passwordStrength(): number {
        const p = this.registerForm.get('password')?.value || '';
        if (!p) return 0;
        let score = 0;
        if (p.length >= 8) score++;
        if (/[A-Z]/.test(p)) score++;
        if (/[0-9]/.test(p)) score++;
        if (/[^A-Za-z0-9]/.test(p)) score++;
        return score;
    }

    get strengthLabel(): string {
        const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
        return labels[this.passwordStrength] || '';
    }

    get strengthColor(): string {
        const colors = ['', '#ef4444', '#f59e0b', '#3b82f6', '#10b981'];
        return colors[this.passwordStrength] || '';
    }

    togglePassword() { this.showPassword = !this.showPassword; }
    toggleConfirm() { this.showConfirm = !this.showConfirm; }

    onRegister() {
        this.errorMsg = '';
        this.successMsg = '';

        if (this.registerForm.invalid) {
            this.registerForm.markAllAsTouched();
            // Show a specific common error if passwords mismatch
            if (this.registerForm.hasError('passwordMismatch')) {
                 this.errorMsg = 'Passwords do not match.';
            } else {
                 this.errorMsg = 'Please ensure all required fields are filled out correctly.';
            }
            return;
        }

        this.loading = true;

        const payload = this.registerForm.value;

        this.http.post<any>(
            'http://localhost:8080/api/v1/auth/register', payload
        ).subscribe({
            next: (res) => {
                this.loading = false;
                this.successMsg = res.message || 'Registration successful!';
                setTimeout(() => this.router.navigate(['/login']), 1500);
            },
            error: (err) => {
                this.loading = false;
                this.errorMsg =
                    err.error?.message || 'Registration failed. Please try again.';
            }
        });
    }
}