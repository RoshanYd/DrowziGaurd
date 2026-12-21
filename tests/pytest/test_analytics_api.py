"""
DrowsiGuard — Automated QA Suite: Analytics Service & Risk Engine
Covers: Functional, RBAC/Security (OWASP A01/A07), Boundary Value Analysis (BVA),
PDF Compliance Report generation, and Load/Latency assertions.
"""

import importlib.util
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[2]
ANALYTICS_DIR = ROOT / "apps" / "analytics-service"
if str(ANALYTICS_DIR) not in sys.path:
    sys.path.insert(0, str(ANALYTICS_DIR))

from services.risk_calculator import RiskCalculator  # noqa: E402


def _load_analytics_main():
    spec = importlib.util.spec_from_file_location("analytics_main", ANALYTICS_DIR / "main.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


analytics_main = _load_analytics_main()


# ─── In-Memory Supabase Query Mock ───────────────────────────────────────────
class _FakeTableQuery:
    def __init__(self, rows):
        self._rows = list(rows)

    def select(self, *_args, **_kwargs):
        return self

    def eq(self, column, value):
        self._rows = [r for r in self._rows if r.get(column) == value]
        return self

    def gte(self, column, value):
        self._rows = [r for r in self._rows if str(r.get(column, "")) >= str(value)]
        return self

    def execute(self):
        return SimpleNamespace(data=self._rows)


class _FakeSupabaseClient:
    def __init__(self, store):
        self._store = store

    def table(self, name):
        return _FakeTableQuery(self._store.get(name, []))


def _sample_store():
    now = datetime.utcnow()
    shift_start = (now - timedelta(hours=5)).isoformat() + "Z"
    return {
        "profiles": [
            {"id": "drv-1", "full_name": "Rohan Kumar", "role": "driver"},
            {"id": "drv-2", "full_name": "Aman Verma", "role": "driver"},
            {"id": "mgr-1", "full_name": "Priya Nair", "role": "manager"},
        ],
        "shifts": [
            {
                "id": "shift-1",
                "driver_id": "drv-1",
                "vehicle_plate": "DL-01-AX-9942",
                "status": "active",
                "start_time": shift_start,
                "end_time": None,
                "profiles": {"full_name": "Rohan Kumar"},
            }
        ],
        "fatigue_events": [
            {
                "id": "evt-1",
                "shift_id": "shift-1",
                "driver_id": "drv-1",
                "event_type": "microsleep",
                "perclos_score": 0.42,
                "created_at": (now - timedelta(minutes=20)).isoformat() + "Z",
            },
            {
                "id": "evt-2",
                "shift_id": "shift-1",
                "driver_id": "drv-1",
                "event_type": "yawn",
                "perclos_score": 0.18,
                "created_at": (now - timedelta(minutes=10)).isoformat() + "Z",
            },
            {
                "id": "evt-3",
                "shift_id": "shift-1",
                "driver_id": "drv-1",
                "event_type": "distraction",
                "perclos_score": 0.25,
                "created_at": (now - timedelta(minutes=5)).isoformat() + "Z",
            },
        ],
    }


@pytest.fixture
def api_client(monkeypatch):
    store = _sample_store()
    monkeypatch.setattr(analytics_main, "get_supabase", lambda: _FakeSupabaseClient(store))
    analytics_main.app.dependency_overrides.clear()
    yield TestClient(analytics_main.app)
    analytics_main.app.dependency_overrides.clear()


def _as_user(user_id: str, role: str):
    async def _override():
        return analytics_main.AuthUser(id=user_id, email=f"{user_id}@drowsiguard.test", role=role)

    analytics_main.app.dependency_overrides[analytics_main.verify_supabase_user] = _override


# ─── 1. Smoke & Health Tests ─────────────────────────────────────────────────
def test_health_and_root_endpoints(api_client):
    r_root = api_client.get("/")
    assert r_root.status_code == 200
    assert r_root.json()["status"] == "healthy"

    r_health = api_client.get("/health")
    assert r_health.status_code == 200
    assert r_health.json()["status"] == "ok"


# ─── 2. Security: Authentication & RBAC / IDOR Tests ─────────────────────────
@pytest.mark.parametrize(
    "endpoint",
    [
        "/api/analytics/driver/drv-1/risk",
        "/api/analytics/shift/shift-1/summary",
        "/api/analytics/fleet/overview",
        "/api/analytics/report/drv-1/pdf",
    ],
)
def test_unauthenticated_requests_rejected_401(api_client, endpoint):
    res = api_client.get(endpoint)
    assert res.status_code == 401


def test_driver_cannot_access_other_driver_or_fleet_overview(api_client):
    _as_user("drv-1", "driver")

    res_idor = api_client.get("/api/analytics/driver/drv-2/risk")
    assert res_idor.status_code == 403

    res_pdf_idor = api_client.get("/api/analytics/report/drv-2/pdf")
    assert res_pdf_idor.status_code == 403

    res_fleet = api_client.get("/api/analytics/fleet/overview")
    assert res_fleet.status_code == 403


def test_driver_can_access_own_risk_and_shift_summary(api_client):
    _as_user("drv-1", "driver")

    res_risk = api_client.get("/api/analytics/driver/drv-1/risk?days=7")
    assert res_risk.status_code == 200
    body = res_risk.json()
    assert body["driver_id"] == "drv-1"
    assert body["total_events"] == 3
    assert body["microsleep_count"] == 1
    assert 0.0 <= body["risk_score"] <= 100.0
    assert body["risk_level"] in {"LOW", "MEDIUM", "HIGH", "CRITICAL"}

    res_shift = api_client.get("/api/analytics/shift/shift-1/summary")
    assert res_shift.status_code == 200
    assert res_shift.json()["vehicle_plate"] == "DL-01-AX-9942"


def test_manager_can_access_fleet_overview_and_any_driver(api_client):
    _as_user("mgr-1", "manager")

    res_fleet = api_client.get("/api/analytics/fleet/overview")
    assert res_fleet.status_code == 200
    fleet = res_fleet.json()
    assert fleet["total_drivers"] == 2
    assert fleet["active_shifts"] == 1
    assert len(fleet["hourly_distribution"]) == 24

    res_driver = api_client.get("/api/analytics/driver/drv-1/risk")
    assert res_driver.status_code == 200


# ─── 3. Boundary Value Analysis (BVA) & Error Handling ───────────────────────
def test_days_query_parameter_boundaries(api_client):
    _as_user("mgr-1", "manager")

    assert api_client.get("/api/analytics/driver/drv-1/risk?days=0").status_code == 422
    assert api_client.get("/api/analytics/driver/drv-1/risk?days=91").status_code == 422
    assert api_client.get("/api/analytics/driver/drv-1/risk?days=1").status_code == 200
    assert api_client.get("/api/analytics/driver/drv-1/risk?days=90").status_code == 200


def test_not_found_resources_return_404(api_client):
    _as_user("mgr-1", "manager")

    assert api_client.get("/api/analytics/driver/nonexistent/risk").status_code == 404
    assert api_client.get("/api/analytics/shift/nonexistent/summary").status_code == 404


# ─── 4. PDF Compliance Report Functional Test ────────────────────────────────
def test_pdf_compliance_report_generation(api_client):
    _as_user("drv-1", "driver")
    res = api_client.get("/api/analytics/report/drv-1/pdf?days=7")
    assert res.status_code == 200
    assert res.headers["content-type"] == "application/pdf"
    assert "drowsiguard_report_" in res.headers.get("content-disposition", "")
    assert res.content.startswith(b"%PDF-")


# ─── 5. Risk Calculator Unit & Domain Logic Tests ────────────────────────────
def test_compute_risk_score_bounds_and_tiers():
    low_score, low_lvl = analytics_main.compute_risk_score(0.0, 0.0, 0.05, 1.0)
    assert low_score < 25
    assert low_lvl == "LOW"

    crit_score, crit_lvl = analytics_main.compute_risk_score(10.0, 1.0, 0.9, 12.0)
    assert crit_score == 100.0
    assert crit_lvl == "CRITICAL"


def test_comprehensive_risk_calculator_severity_and_circadian_weights():
    empty = RiskCalculator.compute_comprehensive_risk([], datetime(2026, 12, 1, 10, 0))
    assert empty["risk_score"] == 0.0
    assert empty["risk_level"] == "LOW"

    # Late night (3 AM -> 1.5x) should score higher than midday (12 PM -> 0.8x)
    events = [
        {"event_type": "microsleep", "perclos_score": 0.45},
        {"event_type": "microsleep", "perclos_score": 0.50},
    ]
    night = RiskCalculator.compute_comprehensive_risk(
        events,
        datetime(2026, 12, 1, 3, 0),
        datetime(2026, 12, 1, 7, 0),
    )
    day = RiskCalculator.compute_comprehensive_risk(
        events,
        datetime(2026, 12, 1, 12, 0),
        datetime(2026, 12, 1, 16, 0),
    )
    assert night["time_multiplier"] == 1.5
    assert day["time_multiplier"] == 0.8
    assert night["risk_score"] > day["risk_score"]


# ─── 6. Performance & Concurrent Load Smoke Test ─────────────────────────────
def test_concurrent_risk_api_latency_under_load(api_client):
    _as_user("mgr-1", "manager")
    latencies_ms = []

    def _hit():
        t0 = time.perf_counter()
        r = api_client.get("/api/analytics/driver/drv-1/risk?days=7")
        latencies_ms.append((time.perf_counter() - t0) * 1000.0)
        return r.status_code

    with ThreadPoolExecutor(max_workers=8) as pool:
        statuses = list(pool.map(lambda _: _hit(), range(40)))

    assert all(code == 200 for code in statuses)
    p95 = sorted(latencies_ms)[int(0.95 * len(latencies_ms)) - 1]
    assert p95 < 250.0, f"p95 latency too high: {p95:.2f}ms"
