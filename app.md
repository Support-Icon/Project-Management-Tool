# Security Assessment Scoping — ProjectFlow (`Support-Icon/Project-Management-Tool`)

## 1. Application Scope (Web App & API)

| Question | Response | Notes / Evidence |
| :--- | :--- | :--- |
| **Total number of web applications / URLs in scope ★** | **1 web application** (2 origins: Frontend SPA + Backend API) | Frontend: React SPA (GitHub Pages / custom domain)<br>Backend: FastAPI API (AWS Lambda Function URL) |
| **Number of unique pages / screens per application (approx.) ★** | **18 unique routes/pages** (**Medium: 11–30**) | Public/Guest: `/login`, `/join/:guestToken`, `/join/:guestToken/room`<br>Authenticated: `/`, `/projects`, `/profile`, `/kanban/:projectId`, `/users`, `/reports`, `/analytics`, `/team-work`, `/attendance`, `/leaves`, `/meet`, `/meet/:meetingId`, `/meet/:meetingId/summary`, `/settings`, `/messages` (`/:conversationId`), `/ai-chat` + modals (`TaskModal`, `ProjectModal`, `DailyUpdateModal`, `AiChatPanel`) |
| **Number of user roles / privilege levels ★** | **5 roles** (4 authenticated + 1 guest) | `admin`, `manager`, `team_lead`, `member`, `guest` (scoped meeting JWT), plus `X-Cron-Secret` for internal cron endpoints |
| **Number of API endpoints in scope ★** | **90 REST endpoints** | Across 15 FastAPI routers + `/` and `/health`. OpenAPI/Swagger docs enabled by default at `/docs`, `/redoc`, `/openapi.json`. |
| **Application complexity** | **High / Complex** | Multi-tenant (company-scoped) SaaS app with RBAC dashboards, Kanban DnD, WebRTC meeting signaling & guest tokens, chat + file attachments, attendance/leaves, AI chat/agent, and scheduled email reports. |
| **Business criticality / data sensitivity** | **Medium–High** | Handles user PII (names, emails, avatars, attendance/leave records), internal chat & file attachments, AES-GCM encrypted SMTP/AI API keys, and JWTs. No payment/card data. |
| **Technology stack (language / framework)** | **Frontend:** React 18, Vite 5, React Router v6, Tailwind CSS, Axios, Recharts, `@hello-pangea/dnd`<br>**Backend:** Python 3.12, FastAPI, Uvicorn/Gunicorn, Motor/PyMongo (MongoDB Atlas), `python-jose`, `bcrypt`, `cryptography`, `boto3`, `httpx` | Deployed on GitHub Pages (FE) and AWS Lambda ECR container (BE). |
| **Known security controls in place** | • `bcrypt` password hashing (10 rounds)<br>• HS256 JWT auth (30-day expiry, stored in `localStorage`)<br>• Company-level multi-tenancy & RBAC (`roles.py`, `deps.py`)<br>• AES-GCM encryption (`ENCRYPTION_KEY`) for stored credentials<br>• CORS origin allowlist (`CORSMiddleware`)<br>• Public registration disabled (`POST /api/auth/register` returns `403`)<br>• `X-Cron-Secret` header check on `/api/internal/*` | — |
| **Any modules / pages explicitly OUT of scope?** | **None specified** `[Decision required]` | Optionally exclude `/health`, `/`, `/api/internal/*`, or external LLM/SMTP providers. |
| **Is source code review being bundled with this test?** | **Yes** `[Decision required]` | — |

---

## 2. Source Code Review Scope

| Question | Response | Notes / Evidence |
| :--- | :--- | :--- |
| **Number of repositories / applications in scope ★** | **1 repository** (2 deployable units: `frontend/` and `backend/`) | Monorepo: `https://github.com/Support-Icon/Project-Management-Tool.git` |
| **Primary programming language(s) ★** | **Mixed** (JavaScript/JSX, Python, Shell) | React/JSX (`frontend/src`), Python (`backend/app`, `scripts/`), Shell (`scripts/`) |
| **Approximate lines of code (total) ★** | **~12,706 LOC** | • `frontend/src`: 8,942 lines<br>• `backend/app`: 3,598 lines<br>• `scripts`: 166 lines |
| **Repository structure** | **Monorepo** | `frontend/` (Vite React SPA), `backend/` (FastAPI modular monolith: `routers/`, `services/`), `scripts/`, `.github/workflows/` |
| **Number of critical / high-risk modules for focused review** | **8 modules** | 1. Auth & JWT (`auth.py`, `security.py`, `deps.py`)<br>2. Multi-tenant RBAC (`roles.py`)<br>3. Encryption & Settings (`encryption.py`, `settings.py`)<br>4. Meetings & Guest Access / Signaling (`meetings.py`)<br>5. Messaging & File Attachments (`messages.py`)<br>6. AI Agent & LLM (`ai.py`, `agent.py`, `llm.py`)<br>7. User Management & Avatars (`users.py`)<br>8. Internal Cron Endpoints (`internal.py`) |
| **Review depth required ★** | **Manual + Automated (Hybrid)** `[Decision required]` | Recommended due to multi-tenant RBAC, custom AES-GCM crypto, guest JWTs, file uploads, and AI agent logic. |

---

## 3. Code Access & Delivery

| Question | Response | Notes / Evidence |
| :--- | :--- | :--- |
| **How will code be shared? ★** | **Git repository access** | `https://github.com/Support-Icon/Project-Management-Tool.git` |
| **Is existing SAST output available?** | **No** | No SAST scanners (CodeQL, Semgrep, SonarQube, etc.) configured in `.github/workflows/`. |
| **Is CI/CD pipeline integration required?** | `[Decision required]` | GitHub Actions is already used (`.github/workflows/`). |
| **Coding standards / security guidelines to review against** | **OWASP ASVS Level 2 / OWASP Top 10 & API Security Top 10** `[Decision required]` | — |
| **Any files / directories explicitly OUT of scope?** | `frontend/node_modules/`, `frontend/dist/`, `frontend/package-lock.json`, `backend/.venv/`, `__pycache__/`, `.docker-cache/` | Third-party dependencies and build/cache artifacts. |
| **Is a developer walkthrough / knowledge-transfer session required?** | `[Decision required]` | Recommended (1–2 hours) for first-time reviews. |

---

## 4. Cloud Scope

| Question | Response | Notes / Evidence |
| :--- | :--- | :--- |
| **Cloud provider(s) in scope ★** | **AWS** *(+ MongoDB Atlas DBaaS & GitHub Pages)* | AWS `us-east-1` (Lambda/ECR) and `ap-south-1` default (SES). |
| **Number of cloud accounts / subscriptions / projects ★** | **1 AWS account** `[Confirm if dev/staging accounts exist]` | — |
| **Type of assessment required ★** | **CSPM (Configuration Review) + Container Image & Serverless (Lambda) Review** | Application VAPT is covered in Section 1. |
| **Number of cloud services / resource types in scope** | **6 AWS services:** `Lambda` (Function URL, `AuthType NONE`), `ECR`, `IAM`, `KMS` (`alias/aws/lambda`), `SES` (optional), `CloudWatch Logs` | — |
| **Environment(s) in scope** | **Production** `[Confirm if Staging/Dev exist]` | `projectflow-backend` Lambda + GitHub Pages (`gh-pages`). |
| **Are Kubernetes / container workloads in scope?** | **Container workload: Yes (Docker on AWS Lambda)**<br>**Kubernetes: No** | `backend/Dockerfile` (`python:3.12-slim-bookworm` + AWS Lambda Web Adapter) pushed to ECR. |
| **Number of Kubernetes clusters (if applicable)** | **0** (N/A) | — |

---

## 5. Cloud Access & Standards

| Question | Response | Notes / Evidence |
| :--- | :--- | :--- |
| **Access method for assessment ★** | **Read-only IAM role** | Least-privilege read-only IAM role in the AWS account. |
| **Compliance benchmark to assess against** | **CIS AWS Foundations Benchmark / AWS Well-Architected Security Pillar** `[Decision required]` | — |
| **Is IAM / privilege escalation testing in scope?** | **Yes** *(Recommended)* | Covers `projectflow-backend-lambda-role` and the GitHub Actions IAM user (`iam:CreateRole`, `iam:AttachRolePolicy`, `iam:PassRole`, ECR, Lambda). |
| **Are third-party SaaS integrations / federated accounts in scope?** | **Yes** | **GitHub Actions** (holds AWS keys & app secrets), **MongoDB Atlas** (`0.0.0.0/0` network access), and optional **Resend / Gmail SMTP / LLM API** integrations. |
| **Any specific services or accounts explicitly OUT of scope?** | **None specified** `[Decision required]` | — |
| **Is a remediation workshop / cloud hardening session required?** | `[Decision required]` | Recommended to review IAM least-privilege, Lambda Function URL exposure, and MongoDB Atlas network access. |