# DrowsiGuard — Detailed Test Case Specification & Requirements Traceability Matrix (RTM)

| Metadata Field | Value |
| :--- | :--- |
| **Document ID** | `DG-QA-TC-002` |
| **Version** | `1.0.0` |
| **Linked Test Plan** | [01_TEST_PLAN.md](./01_TEST_PLAN.md) |
| **Total Formal Test Cases** | `28` Cases across 7 Modules (`24` Automated + `4` Manual/Visual UI Checks) |

---

## 1. Requirements Traceability Matrix (RTM)

| Req ID | Business / Technical Requirement | Test Case IDs | Automated / Manual Verification |
| :--- | :--- | :--- | :--- |
| **REQ-AUTH-01** | Dual-role email/password signup & login (`driver`, `manager`) with complexity enforcement | `TC-AUTH-001` .. `TC-AUTH-004` | Automated (`auth_and_security.test.mjs`) + Manual UI |
| **REQ-AUTH-02** | Continue with Google OAuth & Cross-Browser email verification without PKCE failure | `TC-AUTH-005` .. `TC-AUTH-006` | Automated (`auth_and_security.test.mjs`) |
| **REQ-RBAC-01** | Enforce route, API proxy, JWT & PostgreSQL RLS isolation between Driver and Manager | `TC-RBAC-001` .. `TC-RBAC-004` | Automated (`test_analytics_api.py`, `auth_and_security.test.mjs`) |
| **REQ-CV-01** | Distinguish normal blinks (≤350 ms) from precursor (<2.0 s), microsleep (≥2.0 s), yawns (≥2.0 s), distraction (>2.0 s) | `TC-CV-001` .. `TC-CV-005` | Code-verified + Live Browser Check |
| **REQ-DRV-01** | Driver Cabin shift start/stop lifecycle, telemetry DB persistence, volume/mute & camera toggle | `TC-DRV-001` .. `TC-DRV-004` | Automated + Live Driver Flow |
| **REQ-MGR-01** | Fleet Manager live map, Supabase Realtime event stream, filtering & PDF compliance export | `TC-MGR-001` .. `TC-MGR-003` | Automated (`test_analytics_api.py`) |
| **REQ-API-01** | FastAPI composite risk score calculation, query boundary validation (`1..90`), concurrency resilience | `TC-API-001` .. `TC-API-004` | Automated (`test_analytics_api.py`) |
| **REQ-ML-01** | LSTM train/val normalization consistency, edge-case robustness, INT8 ONNX latency <15 ms | `TC-ML-001` .. `TC-ML-004` | Automated (`test_ml_pipeline.py`) |

---

## 2. Detailed Test Cases

### Module A: Authentication & Cross-Browser Resilience (`TC-AUTH`)

| Test Case ID | Title | Priority | Type | Preconditions | Test Data & Steps | Expected Result | Status & Execution |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-AUTH-001** | Password Strength Boundary (7 vs 8 chars & rules) | P1 | Functional / BVA | On `/register` or calling `validatePasswordStrength` | 1. Test `"Ab1!xyz"` (7 chars).<br>2. Test `"lowercase1!"` (no upper).<br>3. Test `"UPPERCASE1!"` (no lower).<br>4. Test `"NoNumbersOrSym"` (no digit/sym).<br>5. Test `"SafePass1"`. | 1-4 return specific validation error strings; 5 passes (`null`). | **PASS** (`auth_and_security.test.mjs`) |
| **TC-AUTH-002** | Register Driver & Manager via Email + Password | P1 | Functional / E2E | Valid Supabase env configured | 1. Open `/register`.<br>2. Toggle `Driver Cabin` or `Fleet Manager`.<br>3. Submit valid name, email, strong matching password. | Creates Supabase auth user + `profiles` row via `handle_new_user()` trigger; shows email verification confirmation or routes to role dashboard. | **PASS** (Verified in Staging) |
| **TC-AUTH-003** | Sign In Routes User by PostgreSQL Role (Not Client Toggle) | P1 | Security / Functional | Existing Driver account tries login with `Fleet Manager` tab clicked | 1. Open `/login`.<br>2. Select `Fleet Manager` toggle.<br>3. Enter Driver credentials and sign in. | App queries `profiles.role`, sees `driver`, and redirects to `/driver` instead of `/manager`. | **PASS** (`login/page.tsx` + `proxy.ts`) |
| **TC-AUTH-004** | Password Mismatch Validation on Registration | P2 | Negative | On `/register` | 1. Enter `"SafePass1"` and `"SafePass2"` in Confirm Password.<br>2. Submit form. | Submission blocked client-side with `"Passwords do not match."` | **PASS** (Verified) |
| **TC-AUTH-005** | Cross-Browser Email Confirmation (`/auth/confirm`) | P1 | Compatibility / Regression | Email sent using `createEmailFlowClient()` (`flowType: "implicit"`) | 1. Register on Chrome.<br>2. Open verification link in Edge (`#access_token=...` or `?token_hash=...`).<br>3. Inspect URL bar after load. | Session resolves cleanly without `PKCE code verifier not found`; `window.history.replaceState` strips sensitive tokens from URL bar. | **PASS** (`auth_and_security.test.mjs` + Prod check) |
| **TC-AUTH-006** | Forgot Password & Reset Password Cross-Browser Fallback | P1 | Functional / Regression | User requests recovery on `/forgot-password` | 1. Submit registered email.<br>2. Open recovery link -> `/auth/confirm?next=/reset-password`.<br>3. Set new strong password on `/reset-password`. | Password updates cleanly and redirects to `/login?status=password-updated`. Old PKCE links redirect gracefully to `/forgot-password`. | **PASS** (`callback/route.ts`, `confirm/page.tsx`) |

---

### Module B: Role-Based Access Control (RBAC) & Security (`TC-RBAC`)

| Test Case ID | Title | Priority | Type | Preconditions | Test Data & Steps | Expected Result | Status & Execution |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-RBAC-001** | Unauthenticated User Blocked from Protected Routes & API | P1 | Security | No active cookies / Bearer token | 1. Request `/driver`, `/manager`, `/api/analytics/driver/drv-1/risk` in Next.js.<br>2. Call all 4 FastAPI `/api/analytics/*` routes without `Authorization`. | Pages redirect to `/login?redirect=...`; API routes and FastAPI return HTTP `401`. | **PASS** (`test_analytics_api.py` + `auth_and_security.test.mjs`) |
| **TC-RBAC-002** | Driver Blocked from Manager Portal & Fleet API | P1 | Security / RBAC | Signed in as `role: "driver"` (`drv-1`) | 1. Navigate to `/manager`.<br>2. Call `GET /api/analytics/fleet/overview`. | Next.js `proxy.ts` redirects to `/driver?notice=manager-access-required`; FastAPI & API proxy return HTTP `403`. | **PASS** (`test_analytics_api.py` + `auth_and_security.test.mjs`) |
| **TC-RBAC-003** | IDOR Prevention: Driver Accesses Another Driver's Risk / PDF | P1 | Security / IDOR | Signed in as `drv-1` | 1. `GET /api/analytics/driver/drv-2/risk`<br>2. `GET /api/analytics/report/drv-2/pdf` | Both FastAPI `require_manager_or_self()` and Next.js proxy return HTTP `403 Forbidden`. | **PASS** (`test_analytics_api.py`) |
| **TC-RBAC-004** | Self-Service & Manager Access + Trigger Privilege Escalation Prevention | P1 | Security / RLS | Authenticated `drv-1` & `mgr-1` | 1. `drv-1` calls own risk, shift summary, & PDF.<br>2. `mgr-1` calls `fleet/overview` & `drv-1` risk.<br>3. Inspect SQL `prevent_role_escalation()`. | Step 1 & 2 return HTTP `200`; direct `UPDATE profiles SET role='manager'` >60s post-signup is rejected by PostgreSQL trigger. | **PASS** (`test_analytics_api.py`, `002_auth_hardening.sql`) |

---

### Module C: Driver Cabin & Edge Computer Vision (`TC-CV` & `TC-DRV`)

| Test Case ID | Title | Priority | Type | Preconditions | Test Data & Steps | Expected Result | Status & Execution |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-CV-001** | Natural Blink Filtering vs Drowsiness Precursor | P1 | Functional / AI Vision | Camera active on `/driver` (`EAR_CLOSED_THRESHOLD = 0.22`) | 1. Perform normal blink lasting `150 ms` (`80..450 ms`).<br>2. Hold eyes closed `700 ms` (`350..2000 ms`). | Step 1 sets state `BLINKING` & increments `blinkCount` without triggering alarm. Step 2 sets `DROWSY_PRECURSOR` without DB incident. | **PASS** (Verified in `WebcamMonitor.tsx`) |
| **TC-CV-002** | Microsleep Alarm Trigger & Cooldown Enforcement | P1 | Functional / Safety | Camera active + active shift started | 1. Close eyes (`EAR < 0.22`) continuously for `>= 2000 ms`.<br>2. Verify audio/voice + DB telemetry + 2.5s cooldown. | State transitions to `MICROSLEEP`, fires `AlertOverlay` chime + `"Warning! Be alert!"`, persists event to `fatigue_events`, respects 2500 ms cooldown. | **PASS** (Verified in `WebcamMonitor.tsx`) |
| **TC-CV-003** | Prolonged Yawn & Distraction Detection | P2 | Functional | Camera active | 1. Yawn (`MAR > 0.65`) for `>= 2.0 s`.<br>2. Turn away (`!faceFound`) for `> 2.0 s`. | Step 1 triggers `YAWNING` -> `yawn` event. Step 2 transitions `NO_FACE` -> `DISTRACTED` -> `distraction` event. | **PASS** (Verified in `WebcamMonitor.tsx`) |
| **TC-CV-004** | Camera Permission Denied Graceful Fallback | P2 | Reliability / Negative | Browser camera permission blocked | 1. Open `/driver` with camera permission denied. | Displays friendly error banner; does not crash React component tree or throw unhandled exceptions. | **PASS** (Verified in `WebcamMonitor.tsx`) |
| **TC-DRV-001** | Shift Start / Stop Lifecycle & Validation | P1 | Functional / E2E | Authenticated Driver on `/driver` | 1. Click Start Shift with empty vehicle plate.<br>2. Enter `"DL-01-AX-9942"` and Start Shift.<br>3. End Shift after >10s. | Empty plate rejected (`"Vehicle plate is required"`). Valid start inserts `active` shift & ticks timer; stop sets `status="completed"` & `end_time`. | **PASS** (Verified in `actions.ts`) |
| **TC-DRV-002** | Camera Pause (`Stop Cam`) & Alert Volume/Mute Control | P2 | Usability / UI | On `/driver` | 1. Toggle Stop Cam.<br>2. Adjust volume slider to `0%` (Mute) and `80%`, click Test Sound. | Stop Cam halts MediaStream tracks & clears alerts (`PAUSED`). Volume slider updates state icons & audio gain immediately. | **PASS** (Verified in `driver/page.tsx`) |

---

### Module D: Fleet Manager & FastAPI Analytics (`TC-MGR` & `TC-API`)

| Test Case ID | Title | Priority | Type | Preconditions | Test Data & Steps | Expected Result | Status & Execution |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-MGR-001** | Manager Fleet Overview & Realtime Telemetry Feed | P1 | Integration | Authenticated `mgr-1` on `/manager` | 1. Load Fleet Dashboard.<br>2. Verify active shifts list, `FleetMap`, and Realtime `fatigue_events` subscription. | Displays active shifts and recent events; new `microsleep` event promotes vehicle badge to `critical`. | **PASS** (`manager/page.tsx`, `test_analytics_api.py`) |
| **TC-API-001** | Query Parameter Boundary Validation (`days`) | P2 | BVA | Authenticated `mgr-1` | 1. Call `days=0` and `days=91`.<br>2. Call `days=1` and `days=90`. | `0` and `91` return HTTP `422 Unprocessable Entity`; `1` and `90` return HTTP `200 OK`. | **PASS** (`test_analytics_api.py`) |
| **TC-API-002** | Non-Existent Driver / Shift Error Handling | P2 | Negative | Authenticated `mgr-1` | 1. `GET /api/analytics/driver/nonexistent/risk`<br>2. `GET /api/analytics/shift/nonexistent/summary` | Both return structured HTTP `404 Not Found` (`"Driver not found"` / `"Shift not found"`). | **PASS** (`test_analytics_api.py`) |
| **TC-API-003** | Risk Score Math, Clamping & Circadian Multipliers | P1 | Unit / Functional | `RiskCalculator` & `compute_risk_score` | 1. Test empty shift -> expect `0.0 / LOW`.<br>2. Test extreme input -> expect `100.0 / CRITICAL`.<br>3. Compare 3 AM shift vs 12 PM shift. | Score stays within `[0, 100]`; circadian multiplier `1.5x` (3 AM) scores higher than `0.8x` (12 PM). | **PASS** (`test_analytics_api.py`) |
| **TC-API-004** | Compliance PDF Export Structure & Headers | P1 | Functional | Authenticated user with events | 1. `GET /api/analytics/report/drv-1/pdf?days=7`. | Returns HTTP `200`, `Content-Type: application/pdf`, `attachment` header, valid `%PDF-` binary stream. | **PASS** (`test_analytics_api.py`) |
| **TC-API-005** | Concurrent Load Latency Under 8-Thread Burst | P2 | Non-Functional / Load | FastAPI `TestClient` + 8-worker pool | 1. Execute `40` concurrent `GET /api/analytics/driver/drv-1/risk` requests. | `100%` HTTP `200` responses; p95 latency strictly `< 250 ms`. | **PASS** (`test_analytics_api.py`) |

---

### Module E: ML Pipeline, ONNX Contract & Security Hygiene (`TC-ML` & `TC-SEC`)

| Test Case ID | Title | Priority | Type | Preconditions | Test Data & Steps | Expected Result | Status & Execution |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-ML-001** | Train/Val Normalization Isolation (Zero Data Leakage) | P1 | Regression / ML | Shifted val CSV vs train CSV | 1. Construct `train_ds` (`EAR 0.30/0.12`).<br>2. Pass stats into `val_ds` (`EAR 0.25/0.18`). | `val_ds.feature_mean` & `feature_std` equal `train_ds` stats exactly. | **PASS** (`test_ml_pipeline.py`) |
| **TC-ML-002** | Edge-Case Safety: `<seq_len`, NaNs, Single-Class & Empty CSV | P1 | Boundary / Regression | Synthetic dirty & tiny CSVs | 1. Single-class CSV with 5 rows + 1 `NaN`.<br>2. Empty CSV.<br>3. Full training CLI on `<64` train seqs. | Valid single-class padded cleanly to `(30, 2)`; empty CSV raises `ValueError`; full CLI exits `0`. | **PASS** (`test_ml_pipeline.py`, `ml_verify_edge`) |
| **TC-ML-003** | PyTorch Bi-LSTM Tensor Shape & Output Range | P1 | Unit / ML | `DrowsinessLSTM` instance | 1. Pass `(4, 30, 2)` tensor through `model(x)`. | Output shape `(4, 1)`; `sigmoid(logits)` finite and bounded in `[0, 1]`. | **PASS** (`test_ml_pipeline.py`) |
| **TC-ML-004** | Production ONNX Parity, Discriminative Power & Inference Speed | P1 | ML / Performance | `drowsiness_lstm.onnx` + `inference_metadata.json` | 1. Run `[1, 30, 2]` Alert (`0.33, 0.14`) vs Drowsy (`0.10, 0.72`).<br>2. Benchmark 100 runs.<br>3. Verify stats parity in `WebcamMonitor.tsx`. | `drowsy_prob > alert_prob` & `>= 0.5`; benchmark `p50=0.313 ms`, `p95=0.470 ms`, `max=1.246 ms` (< 15 ms SLA); stats match `WebcamMonitor.tsx`. | **PASS** (`test_ml_pipeline.py`, `auth_and_security.test.mjs`) |
| **TC-USAB-001** | Mobile & Tablet Ergonomics (`44px` Touch Targets & HUD Spacing) | P2 | Usability / Responsive | Chrome DevTools at `390×844` & `768×1024` | 1. Inspect interactive buttons on `/login`, `/register`, `/driver`, `/manager`. | Touch controls enforce `min-h-[44px]`; HUD cards sit cleanly below camera overlay on mobile. | **PASS** (Verified in UI files) |
| **TC-SEC-001** | Gitignore Secret Hygiene & Hardcoded Credential Scan | P1 | Security / Static | Repo root & `apps/web` | 1. Check `.gitignore` & `apps/web/.gitignore` for `.env`, `*.pem`, `*.key`.<br>2. Regex scan all `.ts`/`.tsx`/`.js`/`.mjs` files. | All secret patterns excluded by `.gitignore`; 0 hardcoded secret keys found in source tree. | **PASS** (`auth_and_security.test.mjs`) |
