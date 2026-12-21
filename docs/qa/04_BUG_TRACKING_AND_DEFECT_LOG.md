# DrowsiGuard — Bug Tracking Workflow & Defect Registry

| Metadata Field | Value |
| :--- | :--- |
| **Document ID** | `DG-QA-BUG-004` |
| **Version** | `1.0.0` |
| **System Under Test** | DrowsiGuard Platform (Web + Analytics API + Supabase + ML Pipeline) |
| **QA Role** | Associate Quality Assurance Engineer |

---

## 1. Defect Life Cycle (STLC Standard)

```mermaid
flowchart LR
    New["New (Logged)"] --> Assigned["Assigned (Triaged)"]
    Assigned --> Open["Open / In Progress"]
    Open --> Fixed["Fixed (PR / Commit)"]
    Fixed --> Retest["Pending QA Retest"]
    Retest -->|Pass| Verified["Verified & Closed"]
    Retest -->|Fail| Reopened["Reopened"]
    Reopened --> Open
    Assigned -->|Not a Bug / Out of Scope| Rejected["Rejected / Deferred"]
```

---

## 2. Severity vs. Priority Matrix & Resolution SLAs

| Level | Severity (Technical Impact) | Priority (Business Urgency) | Target Fix SLA |
| :--- | :--- | :--- | :--- |
| **S1 / P1** | **Blocker / Critical** — Safety alert failure, Auth total outage, SQL recursion blocking all logins, security data breach | Immediate hotfix; blocks release | **< 4 hours** |
| **S2 / P2** | **Major** — Core flow broken in common environment (e.g., cross-browser email failure, ML data leakage, broken mobile HUD button) | Must fix before sprint sign-off | **< 24 hours** |
| **S3 / P3** | **Minor** — Edge-case crash on single-class split, UI minor alignment issue, missing tooltip | Scheduled in current/next sprint | **< 3 business days** |
| **S4 / P4** | **Trivial / Enhancement** — Cosmetic polish, doc typos, non-blocking warnings | Backlog / future hardening | **Next release cycle** |

---

## 3. Standardized Bug Report Template

```markdown
- **Bug ID:** BUG-XXX
- **Title:** [Module] Concise description of failure under specific condition
- **Environment:** OS / Browser / Python or Node runtime / Branch & Commit
- **Severity / Priority:** S1-S4 / P1-P4
- **Status:** New | Open | Fixed | Verified | Closed
- **Preconditions:** Required auth state, dataset, or env setup
- **Steps to Reproduce:** Numbered deterministic steps
- **Actual Result:** Observed error, status code, stack trace, or UI failure
- **Expected Result:** Specification-compliant behavior
- **Root Cause Analysis (RCA):** Underlying code/architecture flaw
- **Resolution & Regression Evidence:** Commit SHA + Automated Test ID verifying fix
```

---

## 4. Historical & Active Project Defect Registry

Below is the actual defect log discovered, root-caused, patched, and verified during DrowsiGuard engineering and QA cycles.

| Bug ID | Module | Summary | Severity / Priority | Status | Fix Commit / Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-001** | Supabase RLS | Infinite recursion (`42P17`) in `profiles` SELECT policy blocks sign-in & profile lookups | **S1 / P1** | **Verified & Closed** | `6dc33f6` / `001_initial_schema.sql` |
| **BUG-002** | Security / Deps | High-severity vulnerabilities in earlier Next.js 16.x package tree | **S1 / P1** | **Verified & Closed** | `a1b1b1e` (`next@16.5.0`) |
| **BUG-003** | Auth (Cross-Browser) | `PKCE code verifier not found in storage` when email link opened in external browser/app | **S2 / P2** | **Verified & Closed** | `6cd8596` (`confirm/page.tsx`) |
| **BUG-004** | Driver Cabin UI | Mobile HUD telemetry overlay overlaps camera view and bottom buttons on narrow screens | **S2 / P2** | **Verified & Closed** | `4cc9574` (`WebcamMonitor.tsx`) |
| **BUG-005** | ML Pipeline | Validation & test datasets compute own `mean`/`std` (data leakage vs training split) | **S2 / P2** | **Verified & Closed** | `d2fbd12` (`train_lstm.py`) |
| **BUG-006** | ML Pipeline | `ZeroDivisionError`, `drop_last=True` empty-epoch crash (`<64` seqs), and single-class CM `IndexError` | **S3 / P2** | **Verified & Closed** | `d2fbd12` (`train_lstm.py`) |
| **BUG-007** | Deployment Config | Conflicting root `vercel.json` breaks monorepo `apps/web` build output resolution | **S2 / P2** | **Verified & Closed** | `07b319a` |
| **BUG-008** | Analytics Scalability | `fleet/overview` returns static placeholder `high_risk_drivers: 0` & `avg_fleet_risk: 0.0` pending async worker | **S3 / P3** | **Open (Backlog)** | Tracked for Redis/worker sprint |
| **BUG-009** | Analytics / Python 3.13 | `datetime.utcnow()` emits 109 `DeprecationWarning` logs in `main.py`, `pdf_generator.py`, `risk_calculator.py` | **S4 / P4** | **New (Logged in QA)** | Tracked (`datetime.now(UTC)`) |

---

## 5. Detailed Root Cause Analysis (RCA) Records

### BUG-001 — Supabase RLS Infinite Recursion (`42P17`)
* **Environment:** PostgreSQL / Supabase Auth (`profiles` table)
* **Severity / Priority:** S1 / P1 | **Status:** **Verified & Closed**
* **Steps to Reproduce:** Sign in with any user -> query `SELECT role FROM profiles WHERE id = auth.uid()`.
* **Actual Result:** PostgreSQL returns HTTP `500` with `42P17: infinite recursion detected in policy for relation "profiles"`.
* **Expected Result:** Policy returns caller's own row immediately (`200 OK`).
* **Root Cause Analysis:** The original `"Managers read all profiles"` policy queried `FROM public.profiles` directly inside a RLS policy on `profiles`, triggering self-referential policy evaluation.
* **Fix & Regression Verification:** Extracted role lookup into `public.is_manager()` with `SECURITY DEFINER` and `SET search_path = public` in [001_initial_schema.sql](../../supabase/migrations/001_initial_schema.sql) and [002_auth_hardening.sql](../../supabase/migrations/002_auth_hardening.sql).

### BUG-003 — Cross-Browser Email Verification PKCE Error
* **Environment:** Chrome / Edge / Mobile Gmail In-App Browser (`https://drowzigaurd.vercel.app`)
* **Severity / Priority:** S2 / P2 | **Status:** **Verified & Closed**
* **Steps to Reproduce:**
  1. Register or request password reset on Browser A (Chrome).
  2. Click verification/recovery link inside mail client opening Browser B (Edge / system webview).
* **Actual Result:** Redirected to `/login?error=PKCE+code+verifier+not+found+in+storage...`.
* **Expected Result:** User session is verified cleanly across browsers without PKCE verifier lock-in.
* **Root Cause Analysis:** `@supabase/ssr` `createBrowserClient` defaults to PKCE, storing `code_verifier` in the initiating browser's storage. Opening the email in a different browser lacks that storage key.
* **Fix & Regression Verification:** Added `createEmailFlowClient()` (`flowType: "implicit"`) in [client.ts](../../apps/web/lib/supabase/client.ts), created universal [confirm/page.tsx](../../apps/web/app/auth/confirm/page.tsx) supporting `#access_token`, `token_hash`, and URL hash scrubbing (`window.history.replaceState`), plus fallback handling in [callback/route.ts](../../apps/web/app/auth/callback/route.ts). Locked via `auth_and_security.test.mjs`.

### BUG-005 & BUG-006 — ML Normalization Leakage & Small/Single-Class Split Crashes
* **Environment:** Python 3.13 / PyTorch (`ml-pipeline/train_lstm.py`)
* **Severity / Priority:** S2 / P2 | **Status:** **Verified & Closed** (`d2fbd12`)
* **Steps to Reproduce:**
  1. Inspect `DrowsinessSequenceDataset` instantiation for `val_csv` and `test_csv`.
  2. Pass a CSV with `< 64` training sequences or a test CSV containing only 1 class (`label=1`).
* **Actual Result:**
  - `val_dataset` and `test_dataset` computed independent `mean`/`std`, mismatching production inference stats.
  - `drop_last=True` produced 0 batches -> `FileNotFoundError` at checkpoint reload; `confusion_matrix` `cm[1][0]` raised `IndexError` on 1-class test split.
* **Expected Result:** Val/test strictly reuse training stats; tiny, NaN-dirty, and single-class splits execute without crashing.
* **Fix & Regression Verification:** Added `feature_mean`/`feature_std` injection, `.dropna()`, `drop_last=len(train_dataset) >= args.batch_size`, `labels=[0, 1]`, and fallback checkpoint guard in [train_lstm.py](../../ml-pipeline/train_lstm.py). Verified via `test_ml_pipeline.py` and 3-epoch ONNX export run.

### BUG-008 — Open Scalability Backlog Item: Async Fleet Risk Aggregation
* **Environment:** `apps/analytics-service/main.py` (`GET /api/analytics/fleet/overview`)
* **Severity / Priority:** S3 / P3 | **Status:** **Open (Backlog for Scale Phase)**
* **Actual Result:** `high_risk_drivers` and `avg_fleet_risk` currently return `0` / `0.0` synchronously while driver-level endpoints (`/api/analytics/driver/{id}/risk`) compute live risk scores. Also `events_res` fetches today's events synchronously in memory without pagination.
* **Recommended Enterprise Fix:** Introduce scheduled Redis-backed risk aggregation worker + PostgreSQL materialized summary views + pagination cursor when scaling beyond 500 concurrent active vehicles.
