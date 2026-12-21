# DrowsiGuard — Software Quality Assurance (SQA) Portfolio

End-to-end Quality Assurance documentation and executable test automation suite covering **DrowsiGuard** across Next.js 16 Edge AI, FastAPI Analytics, Supabase PostgreSQL RLS, and PyTorch/ONNX ML Pipelines.

## QA Documentation Suite
1. **[Master Test Plan](./01_TEST_PLAN.md)** | **[CSV Export](./01_TEST_PLAN.csv)** (`DG-QA-MTP-001`) — Scope, Risk Matrix (`RSK-01`..`RSK-06`), Test Pyramid, Environments, Entry/Exit & Suspension Criteria.
2. **[Test Cases & Traceability Matrix (RTM)](./02_TEST_CASES.md)** | **[CSV Export](./02_TEST_CASES.csv)** (`DG-QA-TC-002`) — `28` structured test cases across Auth, RBAC/IDOR, Edge Computer Vision, Driver Cabin, Fleet Manager, FastAPI Analytics, ML/ONNX, Usability & Security.
3. **[Applied Testing Types & Execution Report](./03_TESTING_TYPES_AND_EXECUTION.md)** (`DG-QA-EXEC-003`) — Functional (BVA/EP/Smoke), Regression, Usability & Accessibility, Performance (`0.470 ms` ONNX p95), Load (`8` concurrent threads), Security (OWASP Top 10), Cross-Browser Compatibility, and ML Quality results.
4. **[Bug Tracking & Defect Registry](./04_BUG_TRACKING_AND_DEFECT_LOG.md)** (`DG-QA-BUG-004`) — STLC Defect Lifecycle, Severity/Priority SLA Matrix, Standardized Bug Template, and `BUG-001`..`BUG-009` Root Cause Analysis log.

## Running the Automated Regression Suite

```bash
# Run full automated QA gate (Node Web/Security + Pytest API/ML)
npm test

# Run Web Auth, RBAC, ONNX Contract & Secret Hygiene checks only
npm run test:web

# Run FastAPI Analytics, Security/IDOR, Risk Math & ML/ONNX tests only
npm run test:py
```
