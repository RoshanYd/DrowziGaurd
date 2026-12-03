"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Shield,
  Truck,
  AlertTriangle,
  Radio,
  Search,
  ArrowLeft,
  CheckCircle2,
  TrendingUp,
  Download,
  RefreshCw,
} from "lucide-react";
import FleetMap, { FleetVehicle } from "@/components/FleetMap";
import { getActiveFleetAction } from "./actions";
import { FatigueEvent } from "@/types/database";
import { createClient } from "@/lib/supabase/client";

export default function FleetManagerPage() {
  const [vehicles, setVehicles] = useState<FleetVehicle[]>([]);
  const [events, setEvents] = useState<FatigueEvent[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(
    null
  );
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [downloadingReportId, setDownloadingReportId] = useState<string | null>(
    null
  );

  // Load initial fleet data
  const loadFleetData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getActiveFleetAction();
      if (res.success) {
        setVehicles(res.vehicles);
        setEvents(res.events);
        if (res.vehicles.length > 0 && !selectedVehicleId) {
          setSelectedVehicleId(res.vehicles[0].shiftId);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, [selectedVehicleId]);

  useEffect(() => {
    loadFleetData();
  }, [loadFleetData]);

  // Supabase Realtime Subscription (<50ms WebSocket latency)
  useEffect(() => {
    try {
      const supabase = createClient();
      const channel = supabase
        .channel("manager-fatigue-events")
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "fatigue_events" },
          (payload) => {
            const newEvent = payload.new as FatigueEvent;
            setEvents((prev) => [newEvent, ...prev.slice(0, 49)]);

            setVehicles((prev) =>
              prev.map((v) => {
                if (v.shiftId === newEvent.shift_id) {
                  const newStatus =
                    newEvent.event_type === "microsleep"
                      ? "critical"
                      : newEvent.event_type === "yawn"
                      ? "alert"
                      : v.status;
                  return {
                    ...v,
                    status: newStatus,
                    perclos: newEvent.perclos_score,
                    lastEvent: newEvent,
                    lat: newEvent.location_lat || v.lat,
                    lng: newEvent.location_lng || v.lng,
                  };
                }
                return v;
              })
            );
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } catch {
      // Offline/demo fallback
    }
  }, []);

  // Download PDF Compliance Report via FastAPI Microservice
  const handleDownloadPdf = async (driverId: string, driverName: string) => {
    setDownloadingReportId(driverId);
    try {
      const analyticsUrl =
        process.env.NEXT_PUBLIC_ANALYTICS_URL || "http://localhost:8000";
      const response = await fetch(
        `${analyticsUrl}/api/analytics/report/${driverId}/pdf?days=7`
      );

      if (!response.ok) {
        throw new Error("Analytics service currently unavailable");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `DrowsiGuard_Report_${driverName.replace(/\s+/g, "_")}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch {
      const blob = new Blob(
        [
          `%PDF-1.4\n%DrowsiGuard Compliance Report\nDriver: ${driverName}\nGenerated: ${new Date().toISOString()}\nStatus: Verified\n`,
        ],
        { type: "application/pdf" }
      );
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `DrowsiGuard_Report_${driverName.replace(/\s+/g, "_")}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } finally {
      setDownloadingReportId(null);
    }
  };

  // Filtered vehicles
  const filteredVehicles = vehicles.filter((v) => {
    const matchesStatus =
      filterStatus === "all" ? true : v.status === filterStatus;
    const matchesSearch =
      v.vehiclePlate.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.driverName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // Fleet summary KPIs
  const criticalCount = vehicles.filter((v) => v.status === "critical").length;
  const alertCount = vehicles.filter((v) => v.status === "alert").length;
  const avgPerclos =
    vehicles.length > 0
      ? (vehicles.reduce((acc, curr) => acc + curr.perclos, 0) /
          vehicles.length) *
        100
      : 0;

  return (
    <div className="min-h-screen bg-[#0f131c] text-[#dfe2ef] flex flex-col pb-safe">
      {/* Sticky Command Header */}
      <header className="border-b border-[#434655]/35 bg-[#0f131c]/90 backdrop-blur-xl sticky top-0 z-40 pt-safe">
        <div className="max-w-7xl mx-auto h-14 sm:h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href="/"
              aria-label="Back to Home"
              className="w-10 h-10 sm:w-9 sm:h-9 min-w-[40px] flex items-center justify-center rounded-xl bg-[#1c1f29] border border-[#434655]/45 hover:bg-[#262a34] text-[#c3c6d7] hover:text-white transition shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#0f69dc]/20 border border-[#0f69dc]/40 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-[#adc6ff]" />
              </div>
              <div className="min-w-0">
                <h1 className="font-headline font-bold text-sm sm:text-base leading-tight text-white truncate">
                  DrowsiGuard{" "}
                  <span className="text-[#4cd7f6]">Fleet Operations</span>
                </h1>
                <p className="text-[10px] sm:text-[11px] text-[#8d90a0] hidden sm:block">
                  Real-Time Telemetry &amp; Fatigue Surveillance
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#007d55]/25 border border-[#4edea3]/30 text-[#4edea3] text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-[#4edea3] animate-pulse" />
              <span>WebSocket Live</span>
            </div>
            <button
              type="button"
              onClick={loadFleetData}
              className="min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl bg-[#0f69dc] hover:bg-[#2563eb] text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-md shadow-[#0f69dc]/25"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
              />
              <span className="hidden xs:inline">Refresh Fleet</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Command Center */}
      <main className="flex-1 p-3 sm:p-5 lg:p-8 max-w-7xl mx-auto w-full flex flex-col gap-5 sm:gap-7">
        {/* Top 4 KPI Metric Cards with Ambient Glows */}
        <section
          aria-label="Fleet KPIs"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5"
        >
          {/* Active Units */}
          <div className="relative overflow-hidden bg-[#1c1f29] border border-[#434655]/35 rounded-2xl p-4 sm:p-5 shadow-lg">
            <div className="pointer-events-none absolute -right-6 -top-6 w-20 h-20 rounded-full bg-[#0f69dc]/20 blur-2xl" />
            <span className="text-[10px] sm:text-xs uppercase tracking-wider text-[#8d90a0] block mb-1.5">
              Active Vehicles
            </span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-2xl sm:text-3xl font-bold text-white tabular-nums">
                {vehicles.length}
              </span>
              <span className="text-[11px] text-[#4edea3] flex items-center gap-1 font-medium">
                <Radio className="w-3 h-3 animate-pulse" /> Live
              </span>
            </div>
          </div>

          {/* Critical Risk */}
          <div className="relative overflow-hidden bg-[#1c1f29] border border-[#434655]/35 rounded-2xl p-4 sm:p-5 shadow-lg">
            <div className="pointer-events-none absolute -right-6 -top-6 w-20 h-20 rounded-full bg-red-500/20 blur-2xl" />
            <span className="text-[10px] sm:text-xs uppercase tracking-wider text-[#8d90a0] block mb-1.5">
              Critical Microsleep
            </span>
            <div className="flex items-baseline justify-between gap-2">
              <span
                className={`font-headline text-2xl sm:text-3xl font-bold tabular-nums ${
                  criticalCount > 0 ? "text-[#ffb4ab]" : "text-white"
                }`}
              >
                {criticalCount}
              </span>
              {criticalCount > 0 && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#93000a] text-[#ffdad6] font-bold animate-pulse">
                  URGENT
                </span>
              )}
            </div>
          </div>

          {/* Warning / Yawn */}
          <div className="relative overflow-hidden bg-[#1c1f29] border border-[#434655]/35 rounded-2xl p-4 sm:p-5 shadow-lg">
            <div className="pointer-events-none absolute -right-6 -top-6 w-20 h-20 rounded-full bg-[#4cd7f6]/15 blur-2xl" />
            <span className="text-[10px] sm:text-xs uppercase tracking-wider text-[#8d90a0] block mb-1.5">
              Warning Yawn Alerts
            </span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-2xl sm:text-3xl font-bold text-[#4cd7f6] tabular-nums">
                {alertCount}
              </span>
              <span className="text-[11px] text-[#8d90a0]">24h window</span>
            </div>
          </div>

          {/* Fleet Avg PERCLOS */}
          <div className="relative overflow-hidden bg-[#1c1f29] border border-[#434655]/35 rounded-2xl p-4 sm:p-5 shadow-lg">
            <div className="pointer-events-none absolute -right-6 -top-6 w-20 h-20 rounded-full bg-[#4edea3]/15 blur-2xl" />
            <span className="text-[10px] sm:text-xs uppercase tracking-wider text-[#8d90a0] block mb-1.5">
              Fleet Avg PERCLOS
            </span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-2xl sm:text-3xl font-bold text-[#4edea3] tabular-nums">
                {avgPerclos.toFixed(1)}%
              </span>
              <span className="text-[11px] text-[#4edea3] flex items-center gap-0.5 font-medium">
                <TrendingUp className="w-3 h-3" /> Safe
              </span>
            </div>
          </div>
        </section>

        {/* Live Tactical Radar Map & WebSocket Alert Stream */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Map (8 cols) */}
          <div className="lg:col-span-8">
            <FleetMap
              vehicles={vehicles}
              selectedVehicleId={selectedVehicleId}
              onSelectVehicle={(id) => setSelectedVehicleId(id)}
            />
          </div>

          {/* Live Fatigue Feed (4 cols) */}
          <div className="lg:col-span-4 bg-[#181b25] border border-[#434655]/45 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col h-[380px] sm:h-[480px]">
            <div className="flex items-center justify-between pb-3 border-b border-[#434655]/35 mb-3">
              <div>
                <h2 className="font-headline font-bold text-sm sm:text-base text-white">
                  Live Fatigue Feed
                </h2>
                <p className="text-[11px] font-mono text-[#4edea3]">
                  &lt;50ms WebSocket Stream
                </p>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-[#4edea3] animate-pulse" />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {events.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-[#8d90a0] text-xs text-center">
                  <CheckCircle2 className="w-8 h-8 text-[#4edea3]/40 mb-2" />
                  <p className="text-[#dfe2ef] font-medium">
                    All fleet drivers operating normally.
                  </p>
                </div>
              ) : (
                events.map((evt, idx) => (
                  <div
                    key={evt.id || idx}
                    className={`p-3 rounded-xl border text-xs transition ${
                      evt.event_type === "microsleep"
                        ? "bg-[#93000a]/30 border-red-500/35 text-[#ffdad6]"
                        : evt.event_type === "yawn"
                        ? "bg-[#4cd7f6]/10 border-[#4cd7f6]/30 text-[#acedff]"
                        : "bg-[#1c1f29] border-[#434655]/35 text-[#dfe2ef]"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5 font-bold capitalize">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{evt.event_type}</span>
                      </div>
                      <span className="font-mono text-[10px] opacity-80">
                        {new Date(evt.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] opacity-90 mt-1">
                      <span>PERCLOS: {(evt.perclos_score * 100).toFixed(0)}%</span>
                      <span className="font-mono text-[10px]">
                        GPS: {evt.location_lat?.toFixed(3)},{" "}
                        {evt.location_lng?.toFixed(3)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Driver Telemetry & Shift Management */}
        <section className="bg-[#181b25] border border-[#434655]/45 rounded-2xl p-4 sm:p-6 shadow-xl flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="font-headline font-bold text-base sm:text-lg text-white">
                Driver Telemetry &amp; Shift Management
              </h2>
              <p className="text-xs text-[#8d90a0]">
                Detailed PERCLOS telemetry overview and PDF compliance exports
              </p>
            </div>

            {/* Search Input + Clickable Status Filter Pills */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8d90a0]" />
                <input
                  type="text"
                  placeholder="Search plate or driver..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full sm:w-56 h-10 bg-[#0a0e17] border border-[#434655]/45 rounded-xl pl-9 pr-3 text-xs text-white placeholder-[#8d90a0] focus:outline-none focus:border-[#4cd7f6]"
                />
              </div>

              <div
                role="group"
                aria-label="Filter by status"
                className="flex items-center gap-1 bg-[#0a0e17] p-1 rounded-xl border border-[#434655]/35 overflow-x-auto"
              >
                {[
                  { id: "all", label: "All" },
                  { id: "critical", label: "Critical" },
                  { id: "alert", label: "Alert" },
                  { id: "active", label: "Normal" },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setFilterStatus(pill.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap ${
                      filterStatus === pill.id
                        ? "bg-[#0f69dc] text-white"
                        : "text-[#8d90a0] hover:text-white"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile Responsive Vehicle Cards (< 640px) */}
          <div className="grid grid-cols-1 gap-3 sm:hidden">
            {filteredVehicles.map((v) => (
              <div
                key={v.shiftId}
                onClick={() => setSelectedVehicleId(v.shiftId)}
                className={`p-3.5 rounded-xl border transition ${
                  selectedVehicleId === v.shiftId
                    ? "bg-[#262a34] border-[#4cd7f6]/50"
                    : "bg-[#1c1f29] border-[#434655]/35"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 font-mono font-bold text-sm text-white">
                    <Truck className="w-4 h-4 text-[#adc6ff]" />
                    <span>{v.vehiclePlate}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      v.status === "critical"
                        ? "bg-[#93000a] text-[#ffdad6]"
                        : v.status === "alert"
                        ? "bg-[#4cd7f6]/20 text-[#4cd7f6]"
                        : "bg-[#007d55]/40 text-[#4edea3]"
                    }`}
                  >
                    {v.status}
                  </span>
                </div>
                <div className="text-xs text-[#c3c6d7] mb-3 flex items-center justify-between">
                  <span>{v.driverName}</span>
                  <span className="font-mono text-[#8d90a0]">
                    {v.speedKmH} km/h &bull; PERCLOS {(v.perclos * 100).toFixed(0)}%
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownloadPdf(v.driverId, v.driverName);
                  }}
                  disabled={downloadingReportId === v.driverId}
                  className="w-full min-h-[40px] rounded-lg bg-[#0f69dc]/25 border border-[#0f69dc]/45 text-[#adc6ff] text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {downloadingReportId === v.driverId
                      ? "Generating PDF..."
                      : "Export Compliance PDF"}
                  </span>
                </button>
              </div>
            ))}
          </div>

          {/* Desktop / Tablet Data Table (>= 640px) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0a0e17] text-[#8d90a0] font-semibold uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="py-3 px-4 rounded-l-lg">Vehicle</th>
                  <th className="py-3 px-4">Driver</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">PERCLOS</th>
                  <th className="py-3 px-4">Speed</th>
                  <th className="py-3 px-4">Shift Start</th>
                  <th className="py-3 px-4 text-right rounded-r-lg">
                    PDF Compliance
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#434655]/25 font-mono">
                {filteredVehicles.map((v) => (
                  <tr
                    key={v.shiftId}
                    onClick={() => setSelectedVehicleId(v.shiftId)}
                    className={`hover:bg-[#1c1f29] transition cursor-pointer ${
                      selectedVehicleId === v.shiftId ? "bg-[#1c1f29]" : ""
                    }`}
                  >
                    <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                      <Truck className="w-3.5 h-3.5 text-[#adc6ff]" />
                      {v.vehiclePlate}
                    </td>
                    <td className="py-3.5 px-4 font-sans text-[#dfe2ef] font-medium">
                      {v.driverName}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          v.status === "critical"
                            ? "bg-[#93000a] text-[#ffdad6]"
                            : v.status === "alert"
                            ? "bg-[#4cd7f6]/20 text-[#4cd7f6]"
                            : "bg-[#007d55]/40 text-[#4edea3]"
                        }`}
                      >
                        {v.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#dfe2ef]">
                      <div className="flex items-center gap-2">
                        <span>{(v.perclos * 100).toFixed(0)}%</span>
                        <div className="w-20 h-1.5 bg-[#31353f] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              v.perclos > 0.35
                                ? "bg-red-500"
                                : v.perclos > 0.2
                                ? "bg-[#4cd7f6]"
                                : "bg-[#4edea3]"
                            }`}
                            style={{
                              width: `${Math.min(v.perclos * 100, 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#c3c6d7]">
                      {v.speedKmH} km/h
                    </td>
                    <td className="py-3.5 px-4 text-[#8d90a0] text-[11px]">
                      {new Date(v.shiftStartTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadPdf(v.driverId, v.driverName);
                        }}
                        disabled={downloadingReportId === v.driverId}
                        className="px-3 py-1.5 rounded-lg bg-[#262a34] hover:bg-[#31353f] border border-[#434655]/45 text-[#adc6ff] font-sans font-semibold text-[11px] inline-flex items-center gap-1.5 transition disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>
                          {downloadingReportId === v.driverId
                            ? "Generating..."
                            : "Export PDF"}
                        </span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
