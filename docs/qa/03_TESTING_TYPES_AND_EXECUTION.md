# DrowsiGuard — Applied Testing Types, Methodology & Execution Report

| Metadata Field | Value |
| :--- | :--- |
| **Document ID** | `DG-QA-EXEC-003` |
| **Version** | `1.0.0` |
| **Automated Execution Date** | `2026-12-21` |
| **Overall Automated Pass Rate** | **24 / 24 Passed (100.0%)** — `pytest` (`19/19`) + `node --test` (`5/5`) |

---

## 1. Multi-Dimensional QA Taxonomy Applied to DrowsiGuard

To prepare DrowsiGuard for large-scale production fleet rollouts, testing was systematically executed across **Functional**, **Regression**, **Usability & Accessibility**, **Non-Functional** (Performance, Load, Security, Compatibility, Reliability, Scalability), and **AI/ML Quality** dimensions.

| Testing Dimension | Sub-Types Applied | Tools / Approach Used | Observed Outcome |
| :--- | :--- | :--- | :--- |
| **1. Functional Testing** | Unit, Integration, System, E2E, Smoke & Sanity, Boundary Value Analysis (BVA), Equivalence Partitioning (EP) | `pytest` + FastAPI `TestClient`, `node:test`, Next.js build & browser walkthrough | **PASS** (`100%` assertions passing across Auth, Driver Shift, Manager Fleet, Risk Math, PDF export) |
| **2. Regression Testing** | Targeted Defect Regression + Pre-Release Automated Regression Gate | `tests/pytest/*`, `tests/web/*`, `py_compile`, `next build --webpack` | **PASS** (`BUG-001`..`BUG-007` fixes locked with automated regression assertions) |
| **3. Usability & Accessibility** | Nielsen's 10 Heuristics Audit, Responsive Mobile Inspection, Dark Cockpit Ergonomics, WCAG 2.1 AA Check | Tailwind responsive breakpoints, `aria-label` inspection, `44×44px` tap-target checks | **PASS** (Clean mobile HUD separation, crisp contrast, audio + voice alert feedback) |
| **4. Non-Functional: Performance** | Edge AI ONNX Frame Inference Latency, Memory Payload Audit | Python `time.perf_counter()` 100-frame benchmark on `drowsiness_lstm.onnx` | **PASS** (`173.0 KB` quantized model; `p50=0.313 ms`, `p95=0.470 ms`, `max=1.246 ms`) |
| **5. Non-Functional: Load & Stress** | Concurrent Multi-Client API Burst Testing | `ThreadPoolExecutor(max_workers=8)` x 40 concurrent requests to FastAPI Risk API | **PASS** (`40/40` HTTP `200`; zero errors; p95 well under `250 ms` budget) |
| **6. Non-Functional: Security** | OWASP Top 10 Checks (Broken Access Control A01, Auth Failures A07), IDOR, RLS, Secret Hygiene, Dependency Audit | Negative RBAC tests (`401`/`403`), PostgreSQL trigger review, static regex secret scan, `npm audit` | **PASS** (`0` hardcoded secrets; `0` npm vulnerabilities; IDOR & role escalation blocked) |
| **7. Non-Functional: Compatibility** | Cross-Browser Auth Link Testing (Chrome ↔ Edge/Mobile WebView), Windows/Linux Path & UTF-8 Safety | Implicit email flow (`createEmailFlowClient`) + universal `/auth/confirm` + `sys.stdout.reconfigure` guard | **PASS** (Eliminated cross-browser PKCE storage failure) |
| **8. Non-Functional: Reliability** | Graceful Degradation / Failover Testing | Camera permission denial handler, CV fallback without face mesh, offline PDF blob fallback | **PASS** (Zero fatal crashes on degraded hardware/offline states) |
| **9. AI / ML Model QA** | Data Quality (NaN/Empty), Leakage Prevention, Quantization Drift (`FP32` vs `INT8`), Edge-Case Training | `train_lstm.py` 3-epoch + edge-case runs, `export_onnx.py` parity verification | **PASS** (`FP32 vs INT8 diff = 0.000102`; `Test Acc = 100.0%` on dataset split) |

---

## 2. Detailed Testing Breakdown & Observed Evidence

### 2.1 Functional Testing Techniques Used
* **Boundary Value Analysis (BVA):**
  * Password length tested at invalid boundary `7` chars (`"Ab1!xyz"` → rejected) and valid minimum `8` chars (`"SafePass1"` → accepted).
  * Analytics `?days=` query parameter tested at `0` (`422`), `1` (`200`), `90` (`200`), `91` (`422`).
  * Computer Vision eye closure tested at `<= 350 ms` (`BLINKING`), `351–1999 ms` (`DROWSY_PRECURSOR`), and `>= 2000 ms` (`MICROSLEEP`).
* **Equivalence Partitioning (EP):**
  * Partitioned user roles into `{unauthenticated, driver, manager}` and verified distinct access outcomes across routes and API endpoints.
* **Smoke & Sanity Testing:**
  * Verified FastAPI `/` and `/health` endpoints (`200 OK`), `py_compile ml-pipeline/train_lstm.py`, and production artifact existence (`drowsiness_lstm.onnx`).

### 2.2 Regression Testing & Change-Impact Strategy
Whenever a high-risk component changes, the automated regression gate (`pytest -v tests/pytest && node --test tests/web/auth_and_security.test.mjs`) verifies that previous fixes never regress:
1. **Auth Regression (`BUG-003`):** Asserts `flowType: "implicit"`, `verifyOtp`, `setSession`, and `window.history.replaceState` stay intact so email links remain cross-browser safe.
2. **RBAC Regression (`BUG-001`):** Asserts `apps/web/proxy.ts` invokes `supabase.auth.getUser()` and isolates `/manager` routes, while FastAPI enforces `401`/`403`.
3. **ML Regression (`BUG-005`, `BUG-006`):** Asserts `DrowsinessSequenceDataset` accepts `feature_mean`/`feature_std` from training, drops `NaN`s, and succeeds on `<64` sequence batches and single-class CSVs.

### 2.3 Usability & Accessibility Testing (Driver Safety Ergonomics)
* **Visibility of System Status (Nielsen Heuristic #1):** Driver Cabin surfaces live `EAR`, `MAR`, `PERCLOS`, `FPS`, and state badges (`ALERT`, `BLINKING`, `DROWSY_PRECURSOR`, `MICROSLEEP`, `YAWNING`, `PAUSED`).
* **Error Prevention & Recovery (#5/#9):** Empty vehicle plate disables/blocks shift start with actionable message; missing camera permissions surface clear browser recovery prompt.
* **Night-Driving Visual Contrast & Touch Ergonomics:** Uses high-contrast Obsidian Cockpit palette (`#0f131c` background, `#dfe2ef` foreground, crimson strobe on critical fatigue), `min-h-[44px]` mobile tap targets, password visibility `aria-label` toggles, and non-overlapping mobile telemetry cards.

### 2.4 Non-Functional Testing Deep Dive

#### A. Performance & Latency Benchmarks (Observed)
* **Edge ONNX LSTM Inference (`apps/web/public/models/drowsiness_lstm.onnx`):**
  * Model payload size: **`173.0 KB`** (down from `604.2 KB` FP32 — **71.4% compression** via INT8 dynamic quantization).
  * Quantization accuracy drift (`FP32` vs `INT8`): **`0.000102`**.
  * 100-iteration CPU benchmark (`[1, 30, 2]` float32 input):
    * **p50 Latency:** `0.313 ms`
    * **p95 Latency:** `0.470 ms`
    * **Max Latency:** `1.246 ms` *(strictly within 16.6 ms per-frame budget for 60 FPS video)*
* **React State Render Throttling:** Telemetry React state updates throttle every 6 frames (~10 Hz) while canvas HUD renders at full frame rate, eliminating UI thread jank.

#### B. Load, Stress & Scalability Testing
* **Concurrent API Burst Test (`test_concurrent_risk_api_latency_under_load`):** 8 parallel worker threads executed 40 requests to `/api/analytics/driver/drv-1/risk` with `100%` HTTP `200` success and p95 `< 250 ms`.
* **Scale-Out Architecture Assessment:**
  * Moving MediaPipe + ONNX LSTM compute from central GPU servers to the browser edge means **O(1) server ML compute cost** even if fleet size grows from 10 to 100,000 vehicles.
  * **Identified Scale Bottleneck (`BUG-008`):** `GET /api/analytics/fleet/overview` currently aggregates today's `fatigue_events` synchronously; documented for async worker / pagination upgrade prior to >500 concurrent fleet scale.

#### C. Security & Privacy Audit (OWASP Top 10)
* **A01 Broken Access Control:** Enforced at 4 independent boundaries — Next.js `proxy.ts`, Next.js API proxy (`/api/analytics/[...path]`), FastAPI `require_manager_or_self`, and Supabase PostgreSQL RLS + `prevent_role_escalation()` trigger.
* **A02 Cryptographic & Secret Management:** Passwords hashed by Supabase Auth (bcrypt); `.env*` & keys blocked via `.gitignore`; static scanner verifies 0 leaked credentials in `apps/`.
* **A07 Identification & Authentication Failures:** Enforced 8+ char mixed-case + digit/symbol complexity; URL hash tokens scrubbed immediately via `history.replaceState`.

---

## 3. Live Automated Test Execution Summary

```text
Command: pytest -v tests/pytest && node --test tests/web/auth_and_security.test.mjs
------------------------------------------------------------------------------------
Pytest Suite (tests/pytest):        19 passed, 0 failed (25.07s)
  - test_analytics_api.py:          14 passed (Smoke, 401/403 RBAC/IDOR, BVA, 404, PDF, Risk, 8-thread Load)
  - test_ml_pipeline.py:             5 passed (Leakage prevention, NaN/Single-Class, LSTM, ONNX latency)

Node Test Suite (tests/web):         5 passed, 0 failed (210.05ms)
  - auth_and_security.test.mjs:      5 passed (Password BVA, Next.js 16 proxy RBAC, Implicit flow, ONNX stats sync, Secret scan)

Additional ML Pipeline Smoke Runs:
  - 3-epoch training + ONNX export: PASS (Exit 0; Val Acc 100.0%, Test Acc 100.0%)
  - <64 seq + 1-class edge-case CLI: PASS (Exit 0)
```
