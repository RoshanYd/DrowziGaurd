# DrowsiGuard — Master Test Plan (IEEE 829 / ISTQB Aligned)

| Metadata Field | Value |
| :--- | :--- |
| **Document ID** | `DG-QA-MTP-001` |
| **Version** | `1.0.0` |
| **System Under Test (SUT)** | **DrowsiGuard** — Real-Time Driver Fatigue Monitoring & Fleet Safety Platform |
| **Target Scale** | Multi-role SaaS Architecture (Edge AI Browser Inference + Serverless Web + Microservice Analytics + Realtime DB) |
| **QA Role / Author** | Associate Quality Assurance Engineer |
| **Standards Followed** | IEEE 829 Test Documentation, ISTQB Foundation/Agile Syllabi, OWASP Top 10, WCAG 2.1 Level AA |

---

## 1. Objective & Executive Summary

The purpose of this Master Test Plan is to establish a repeatable, risk-based, end-to-end Quality Assurance strategy for **DrowsiGuard**, ensuring functional correctness, sub-second edge AI detection accuracy, strict Role-Based Access Control (RBAC), cross-browser authentication resilience, and horizontal scalability across four distributed subsystems:

1. **Web Client & Edge AI Engine (`apps/web`)**: Next.js 16.5 (React 19), Tailwind CSS v4, MediaPipe 468-landmark `FaceLandmarker`, `onnxruntime-web`, Web Audio API + Web Speech API alerts, and Supabase SSR/PKCE/Implicit Auth.
2. **Analytics Microservice (`apps/analytics-service`)**: Python FastAPI service computing multi-factor fatigue risk scores, shift summaries, fleet-wide metrics, and ReportLab compliance PDF exports.
3. **Database & Realtime Layer (`supabase/migrations`)**: PostgreSQL schema (`profiles`, `shifts`, `fatigue_events`), non-recursive Row-Level Security (`public.is_manager()`), privilege-escalation triggers, and Supabase Realtime WebSockets.
4. **ML Training & Export Pipeline (`ml-pipeline`)**: Feature extraction (`EAR`/`MAR`), windowed PyTorch Bidirectional LSTM with Temporal Attention (`train_lstm.py`), and INT8 quantized ONNX export (`export_onnx.py`).

---

## 2. Scope of Testing

### 2.1 In-Scope Modules
* **Authentication & Session Security**: Email/Password sign-in & registration with password complexity enforcement, Google OAuth (`Continue with Google` for Driver & Manager), Forgot/Reset Password, cross-browser email confirmation (`/auth/confirm`), and SSR session protection (`apps/web/proxy.ts`).
* **Role-Based Access Control (RBAC) & Row-Level Security (RLS)**: Strict separation between `driver` and `manager` roles across Next.js route proxy, `/api/analytics/[...path]` API proxy, FastAPI JWT verification (`verify_supabase_user`), and PostgreSQL RLS policies.
* **Driver Cabin & Edge Computer Vision**: Camera lifecycle (start/pause/flip facing mode, Screen Wake Lock, permission denial handling), EAR/MAR/PERCLOS calculation, wall-clock temporal thresholds (`BLINKING` ≤ 350 ms, `DROWSY_PRECURSOR` 350 ms–2.0 s, `MICROSLEEP` ≥ 2.0 s, `YAWNING` MAR > 0.65 for ≥ 2.0 s, `DISTRACTED` > 2.0 s no face), alert cooldown (2.5 s), Web Audio chime + voice synthesis, and shift persistence.
* **Fleet Manager Radar**: Live active-fleet map (`FleetMap.tsx`), Supabase Realtime WebSocket alert ingestion (`fatigue_events` INSERT stream), search/status filtering, and compliance PDF download.
* **FastAPI Analytics & Risk Engine**: Risk score formulas (`compute_risk_score` & `RiskCalculator`), query parameter validation (`days` 1–90), IDOR prevention (`require_manager_or_self`), and PDF generation (`generate_driver_pdf`).
* **ML Pipeline & ONNX Contract**: Train/val/test normalization isolation, NaN/empty/single-class safety, INT8 ONNX output schema & quantization drift (`inference_metadata.json`).

### 2.2 Out-of-Scope
* Internal third-party cloud infrastructure SLAs of Supabase Auth, Google Cloud OAuth servers, Vercel Edge Network, or Render containers (tested only at integration boundaries and fallback paths).
* Hardware optical sensor calibration for third-party IR dashcams (only standard WebRTC `getUserMedia` camera feeds are in scope).

---

## 3. Quality Risk Assessment & Mitigation Strategy

| Risk ID | Risk Description | Likelihood | Impact | Mitigation / Testing Focus |
| :--- | :--- | :--- | :--- | :--- |
| **RSK-01** | False negative on Microsleep (≥ 2.0 s eye closure fails to alert) | Medium | Critical | Deterministic wall-clock MS validation + ONNX vs FP32 parity tests + CV fallback verification |
| **RSK-02** | Privilege escalation / IDOR (Driver reads Manager fleet data or triggers PDF for another driver) | Medium | Critical | Multi-layer negative RBAC tests across `proxy.ts`, Next API proxy, FastAPI JWT verifier, and PostgreSQL triggers |
| **RSK-03** | Cross-browser PKCE failure when users verify email in Gmail app or secondary browser | High | High | Regression test implicit email flow (`createEmailFlowClient`) + `/auth/confirm` token scrubber & fallback |
| **RSK-04** | Training/Validation normalization data leakage skewing LSTM threshold in production | Medium | High | Automated ML unit & regression tests asserting `val`/`test` reuse `train` mean/std stats |
| **RSK-05** | Mobile Driver Cabin HUD overlap hides critical Start Shift / Stop Alarm controls | Medium | High | Responsive viewport inspection at 360×640, 390×844, 768×1024 with ≥ 44×44 px touch targets |
| **RSK-06** | Unbounded traffic spikes degrade FastAPI risk calculations | Medium | Medium | Concurrent load tests (`ThreadPoolExecutor`), query bounds (`days <= 90`), stateless edge ONNX inference |

---

## 4. Test Strategy & Multi-Layer Pyramid

1. **Static & Security Hygiene Gate (Shift-Left)**: ESLint, TypeScript type-checking (`next build --webpack`), Python bytecode compilation (`py_compile`), `.gitignore` & secret-leak scanning.
2. **Automated Unit & Component Verification (~50%)**: FastAPI `RiskCalculator`, PyTorch `DrowsinessSequenceDataset` / `DrowsinessLSTM`, password validation, normalization stat contracts.
3. **API, Contract & RBAC Integration (~35%)**: FastAPI `TestClient` with mocked Supabase stores testing `401`/`403`/`404`/`422`/`200` flows, ONNX Runtime session contracts, Next.js proxy & `/auth/confirm` contracts.
4. **End-to-End, Usability & Exploratory (~15%)**: Full authentication user journeys (Driver & Manager), camera permission/fallback UI, responsive touch ergonomics, and live deployment verification.

---

## 5. Test Environments & Test Data Matrix

| Environment | Purpose | Stack & Tooling | Test Data Strategy |
| :--- | :--- | :--- | :--- |
| **Local Automated QA** | Pre-commit & CI regression gate | Python 3.13 + `pytest 9.1.1`, `onnxruntime`, `fastapi.testclient`, Node v22 `node --test` | Deterministic synthetic fixtures (`drv-1`, `drv-2`, `mgr-1`), isolated `tmp_path` CSVs, synthetic alert/drowsy `[30, 2]` tensors |
| **Staging / Preview** | Vercel & Render pre-prod validation | Vercel Preview (`next build --webpack`), Render Free (`uvicorn`), Supabase Test Project | Seeded test driver/manager accounts, non-production Gmail alias accounts (`+driver`, `+manager`) |
| **Production** | Live smoke & synthetic monitoring | `https://drowzigaurd.vercel.app`, Supabase Prod, Google OAuth Prod | Smoke health checks (`/health`), non-destructive login/RBAC verification |

---

## 6. Entry & Exit Criteria

### 6.1 Entry Criteria
* Feature code compiles cleanly (`python -m py_compile` and `next build --webpack` pass with 0 errors).
* Environment variables are configured via untracked `.env.local` / `.env` files and database migrations (`001_initial_schema.sql`, `002_auth_hardening.sql`) are applied.
* Mock fixtures and ML test datasets are isolated from production user records.

### 6.2 Exit Criteria (Release Gate)
* **100%** of Critical (`S1`) and High (`S2`) test cases executed and passed (`Pass Rate = 100%` for P1 cases).
* **0** Open `S1` (Blocker) or `S2` (Critical) defects; all fixed defects pass regression retesting.
* Automated suites (`pytest` + `node --test`) pass **100%** post-final commit.
* Zero critical/high npm dependency vulnerabilities (`npm audit` clean).

### 6.3 Suspension & Resumption Criteria
* **Suspend Testing** if Supabase schema RLS recursion (`42P17`) blocks authentication or if quantized ONNX output diverges > `0.01` from FP32 checkpoint.
* **Resume Testing** once root-cause patch is committed, unit regression confirms fix, and smoke suite passes.

---

## 7. Deliverables & Repository Mapping

| Artifact | Purpose | Path |
| :--- | :--- | :--- |
| **Master Test Plan** | Governance, scope, risks, entry/exit gates | [01_TEST_PLAN.md](./01_TEST_PLAN.md) |
| **Test Cases & RTM** | Detailed executable test cases mapped to requirements | [02_TEST_CASES.md](./02_TEST_CASES.md) |
| **Testing Types & Results** | Functional, Regression, Usability, Non-Functional & ML reports | [03_TESTING_TYPES_AND_EXECUTION.md](./03_TESTING_TYPES_AND_EXECUTION.md) |
| **Bug Tracking & Defect Log** | SDLC/STLC Defect Workflow, SLAs, RCA & Defect Registry | [04_BUG_TRACKING_AND_DEFECT_LOG.md](./04_BUG_TRACKING_AND_DEFECT_LOG.md) |
| **Pytest Analytics Suite** | Executable API, RBAC, BVA, PDF, and concurrency tests | [test_analytics_api.py](../../tests/pytest/test_analytics_api.py) |
| **Pytest ML Suite** | Executable dataset, LSTM, and ONNX latency/parity tests | [test_ml_pipeline.py](../../tests/pytest/test_ml_pipeline.py) |
| **Node Web/Security Suite** | Executable auth policy, proxy RBAC, and secret hygiene checks | [auth_and_security.test.mjs](../../tests/web/auth_and_security.test.mjs) |
