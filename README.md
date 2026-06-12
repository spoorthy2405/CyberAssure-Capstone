# CyberAssure 🛡️

CyberAssure is a next-generation, AI-driven cyber insurance platform designed to revolutionize how cyber risk is underwritten, priced, and managed. By integrating advanced Large Language Models (LLMs) and dynamic risk assessment algorithms, CyberAssure shifts the insurance paradigm from "react and pay" to "predict, prevent, and protect."

## 🚀 Key AI Features

This project heavily leverages Artificial Intelligence to automate complex workflows, reduce operational costs, and actively mitigate risk:

- **🤖 AI Underwriter Copilot**: Integrates with LLMs (e.g., Llama 3 via Groq API) to process complex risk applications in seconds. It evaluates a company's security controls (MFA, EDR, Backups), identifies vulnerabilities, and generates a structured summary with approval recommendations and precise premium adjustments.
- **📈 AI-Driven Security Roadmap**: Dynamically generates personalized, actionable recommendations for policyholders based on their risk assessment gaps. It quantifies the financial incentive for better security (e.g., "Implement EDR to save 5% on renewal"), actively driving down the probability of a claim.
- **🧠 Automated Risk Scoring & Algorithmic Pricing**: Computes a real-time Security Score (0-100) based on industry risk factors and data sensitivity. It algorithmically generates customized coverage tiers (Basic, Standard, Premium) with dynamic sub-limits to protect the insurer's loss ratio.
- **💬 Intelligent Cyber Assistant**: Context-aware conversational AI that provides 24/7 policy support and guides users through initial triage during a suspected cyber incident, mitigating claim severity in the critical first hours.

## 🛠️ Core Platform Features

- **Dynamic Customer Dashboard**: A sleek, modern portal (built with Angular and styled with Tailwind CSS) for users to view policies, monitor risk scores, track claims, and download automatically generated PDF policy schedules.
- **Underwriter / Admin Portal**: A specialized view for internal staff to review AI Copilot summaries, override decisions, and manage the policy lifecycle.
- **End-to-End Claims Management**: Seamless pipeline for customers to log incidents, upload forensic evidence, and track claim payouts.

## 💻 Tech Stack

- **Backend**: Java 21, Spring Boot 3, Spring Security (JWT), JPA/Hibernate
- **Frontend**: Angular 17, Tailwind CSS, Tabler Icons
- **AI Integrations**: Llama 3 (via Groq / Ollama API)
- **Database**: H2 (In-Memory) / MySQL (configurable)

## 🏃‍♂️ Getting Started

### Prerequisites
- JDK 21+
- Node.js (v18+)
- Angular CLI

### Backend Setup
1. Navigate to the project root.
2. Run the Spring Boot application:
   ```bash
   mvn spring-boot:run
   ```

### Frontend Setup
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   ng serve
   ```
4. Access the application at `http://localhost:4200`.

---
*Built as a Capstone Project focusing on AI integration within InsurTech.*
