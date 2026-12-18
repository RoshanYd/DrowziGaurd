"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Truck,
  Play,
  Square,
  Activity,
  Volume2,
  VolumeX,
  Volume1,
  ArrowLeft,
  CheckCircle,
  Eye,
  Maximize2,
  Info,
  Video,
  VideoOff,
  Sliders,
  BellRing,
} from "lucide-react";
import WebcamMonitor from "@/components/WebcamMonitor";
import AlertOverlay from "@/components/AlertOverlay";
import BrandLogo from "@/components/BrandLogo";
import UserSessionBadge from "@/components/UserSessionBadge";
import { startShiftAction, stopShiftAction } from "./actions";
import { FatigueEventType, Shift } from "@/types/database";
import { playAlertChime, speakAlertVoice } from "@/lib/speech";

function SegmentedGauge({
  activeCount,
  colorClass,
}: {
  activeCount: number;
  colorClass: string;
}) {
  return (
    <div className="grid grid-cols-10 gap-1 h-2">
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className={`rounded-sm transition-colors duration-150 ${
            i < activeCount ? colorClass : "bg-[#31353f]"
          }`}
        />
      ))}
    </div>
  );
}

export default function DriverCabinPage() {
  const [vehiclePlate, setVehiclePlate] = useState("DL-01-AX-9942");
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [isStartingShift, setIsStartingShift] = useState(false);
  const [shiftError, setShiftError] = useState<string | null>(null);
  const [shiftDurationSeconds, setShiftDurationSeconds] = useState(0);

  // Camera active state (Pause / Resume Camera)
  const [isCameraActive, setIsCameraActive] = useState(true);

  // Fatigue alert state & volume
  const [isAlerting, setIsAlerting] = useState(false);
  const [currentAlertEventType, setCurrentAlertEventType] =
    useState<FatigueEventType | null>(null);
  const [currentPerclos, setCurrentPerclos] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [alertVolume, setAlertVolume] = useState(0.8);
  const [showVolumePopup, setShowVolumePopup] = useState(false);
  const [isTestingVoice, setIsTestingVoice] = useState(false);

  // Real-time telemetry stats
  const [telemetry, setTelemetry] = useState({
    ear: 0.32,
    mar: 0.14,
    perclos: 0.0,
    fps: 60,
    drowsyProb: 0.05,
    blinkCount: 0,
    stateLabel: "ALERT",
  });

  const [eventHistory, setEventHistory] = useState<
    Array<{ type: FatigueEventType; timestamp: string; perclos: number }>
  >([]);

  // Shift duration counter
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (activeShift) {
      interval = setInterval(() => {
        setShiftDurationSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setShiftDurationSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeShift]);

  const formatDuration = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleStartShift = async () => {
    if (!vehiclePlate.trim()) return;
    setIsStartingShift(true);
    setShiftError(null);
    setIsCameraActive(true);
    try {
      const res = await startShiftAction(vehiclePlate);
      if (res.success && res.data) {
        setActiveShift(res.data);
      } else if (res.error) {
        setShiftError(res.error);
      }
    } finally {
      setIsStartingShift(false);
    }
  };

  const handleStopShift = async () => {
    if (!activeShift) return;
    try {
      await stopShiftAction(activeShift.id);
      setActiveShift(null);
      setIsAlerting(false);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAlertTriggered = useCallback(
    (eventType: FatigueEventType, perclosScore: number) => {
      setIsAlerting(true);
      setCurrentAlertEventType(eventType);
      setCurrentPerclos(perclosScore);

      setEventHistory((prev) => [
        {
          type: eventType,
          timestamp: new Date().toLocaleTimeString(),
          perclos: perclosScore,
        },
        ...prev.slice(0, 19),
      ]);
    },
    []
  );

  const handleClearAlert = useCallback(() => {
    setIsAlerting(false);
    setCurrentAlertEventType(null);
  }, []);

  const handleTelemetryUpdate = useCallback(
    (metrics: {
      ear: number;
      mar: number;
      perclos: number;
      fps: number;
      drowsyProb: number;
      blinkCount: number;
      stateLabel: string;
    }) => {
      setTelemetry(metrics);
    },
    []
  );

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const testAlarmBeep = () => {
    if (!soundEnabled || alertVolume <= 0) return;
    setIsTestingVoice(true);
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        playAlertChime(ctx, alertVolume);
      }
      setTimeout(() => {
        speakAlertVoice("Warning! Be alert!", alertVolume);
      }, 150);
    } catch (e) {
      console.warn("Audio test failed:", e);
    } finally {
      setTimeout(() => setIsTestingVoice(false), 1600);
    }
  };

  const earSegments = isCameraActive
    ? Math.max(0, Math.min(10, Math.round((telemetry.ear / 0.45) * 10)))
    : 0;
  const marSegments = isCameraActive
    ? Math.max(0, Math.min(10, Math.round((telemetry.mar / 1.0) * 10)))
    : 0;
  const perclosSegments = isCameraActive
    ? Math.max(0, Math.min(10, Math.round(telemetry.perclos * 10)))
    : 0;

  return (
    <div className="min-h-screen bg-[#0f131c] text-[#dfe2ef] flex flex-col selection:bg-[#0f69dc] selection:text-white pb-safe">
      {/* Compact Sticky Cockpit Header */}
      <header className="border-b border-[#434655]/35 bg-[#0f131c]/90 backdrop-blur-xl sticky top-0 z-40 pt-safe">
        <div className="max-w-7xl mx-auto h-14 sm:h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          {/* Left: Back + Brand */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href="/"
              aria-label="Back to Home"
              className="w-10 h-10 sm:w-9 sm:h-9 min-w-[40px] flex items-center justify-center rounded-xl bg-[#1c1f29] border border-[#434655]/45 hover:bg-[#262a34] text-[#c3c6d7] hover:text-white transition shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo size="sm" />
              <div className="min-w-0">
                <h1 className="font-headline font-bold text-sm sm:text-base leading-tight text-white truncate">
                  DrowsiGuard{" "}
                  <span className="text-[#4cd7f6]">Driver Cabin</span>
                </h1>
                <p className="text-[10px] text-[#8d90a0] hidden sm:block">
                  Blink-Differentiated Edge AI • 60 FPS Telemetry
                </p>
              </div>
            </div>
          </div>

          {/* Right: Active Shift Timer, Volume Pill, Fullscreen */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {activeShift && (
              <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#007d55]/25 border border-[#4edea3]/35 text-[#4edea3] text-[11px] sm:text-xs font-mono font-semibold">
                <div className="w-2 h-2 rounded-full bg-[#4edea3] animate-pulse" />
                <span className="tabular-nums">
                  {formatDuration(shiftDurationSeconds)}
                </span>
              </div>
            )}

            {/* Volume Quick Pill & Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowVolumePopup(!showVolumePopup)}
                aria-label="Adjust Alarm Volume"
                className={`h-10 min-h-[40px] px-2.5 sm:px-3 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 ${
                  !soundEnabled || alertVolume === 0
                    ? "bg-red-500/15 border-red-500/35 text-[#ffb4ab]"
                    : alertVolume < 0.5
                    ? "bg-[#1c1f29] border-amber-500/35 text-amber-400 hover:bg-[#262a34]"
                    : "bg-[#1c1f29] border-[#434655]/50 text-[#dfe2ef] hover:bg-[#262a34]"
                }`}
              >
                {!soundEnabled || alertVolume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : alertVolume < 0.5 ? (
                  <Volume1 className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#4cd7f6]" />
                )}
                <span className="font-mono text-[11px] tabular-nums">
                  {soundEnabled ? `${Math.round(alertVolume * 100)}%` : "Off"}
                </span>
              </button>

              {showVolumePopup && (
                <div className="absolute right-0 top-12 z-50 w-64 bg-[#181b25]/98 border border-[#434655]/60 rounded-2xl p-4 shadow-2xl backdrop-blur-xl animate-fade-in-up">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-[#4cd7f6]" /> Alarm Sound Level
                    </span>
                    <span className="text-xs font-mono font-bold text-[#4cd7f6]">
                      {soundEnabled ? `${Math.round(alertVolume * 100)}%` : "Muted"}
                    </span>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={soundEnabled ? alertVolume : 0}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setAlertVolume(val);
                      if (val > 0 && !soundEnabled) setSoundEnabled(true);
                    }}
                    className="w-full accent-[#4cd7f6] cursor-pointer h-2 bg-[#0a0e17] rounded-lg mb-4"
                  />

                  <div className="grid grid-cols-4 gap-1.5 mb-3 text-[10px] font-mono">
                    {[
                      { label: "Mute", val: 0 },
                      { label: "Low", val: 0.3 },
                      { label: "Med", val: 0.65 },
                      { label: "Max", val: 1.0 },
                    ].map((preset) => (
                      <button
                        type="button"
                        key={preset.label}
                        onClick={() => {
                          if (preset.val === 0) {
                            setSoundEnabled(false);
                          } else {
                            setSoundEnabled(true);
                            setAlertVolume(preset.val);
                          }
                        }}
                        className="py-1.5 px-1.5 rounded-lg border border-[#434655]/45 bg-[#1c1f29] hover:bg-[#262a34] text-[#dfe2ef] text-center transition"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={testAlarmBeep}
                    className="w-full min-h-[40px] py-2 rounded-xl border border-[#0f69dc]/50 bg-[#0f69dc]/25 hover:bg-[#0f69dc]/40 text-[#adc6ff] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <BellRing className="w-3.5 h-3.5" /> Test Voice &amp; Siren
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleFullScreen}
              className="w-10 h-10 min-w-[40px] rounded-xl border border-[#434655]/45 bg-[#1c1f29] hover:bg-[#262a34] text-[#c3c6d7] hover:text-white transition hidden sm:flex items-center justify-center"
              title="Toggle Fullscreen"
              aria-label="Toggle Fullscreen"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            <UserSessionBadge />
          </div>
        </div>
      </header>

      {/* Main Responsive Cockpit Layout (12-Col Desktop / Stacked Mobile & Tablet) */}
      <main className="flex-1 p-3 sm:p-5 lg:p-6 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Left 7 Columns: Optical Monitor & Shift Command Deck */}
        <section className="lg:col-span-7 flex flex-col gap-3.5 sm:gap-4">
          {/* Optical Webcam Feed + Docked Telemetry Bar */}
          <WebcamMonitor
            shiftId={activeShift?.id || "preview-shift"}
            isCameraActive={isCameraActive}
            onToggleCameraActive={(active) => setIsCameraActive(active)}
            onAlert={handleAlertTriggered}
            onClearAlert={handleClearAlert}
            onTelemetryUpdate={handleTelemetryUpdate}
          />

          {/* Shift & Vehicle Command Deck (Thumb-Ergonomic 48px Controls) */}
          <div className="bg-[#1c1f29] border border-[#434655]/40 rounded-2xl p-3.5 sm:p-4 shadow-lg flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8d90a0]">
                Shift &amp; Vehicle Telemetry
              </span>
              <span className="text-[11px] font-mono font-medium text-[#4edea3] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4edea3]" />
                {activeShift ? "Shift Recording Live" : "Standby Mode"}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
              {/* Vehicle Plate Input (>= 48px height) */}
              <div className="relative flex-1 flex items-center">
                <Truck className="w-4 h-4 absolute left-3.5 text-[#8d90a0] pointer-events-none" />
                <input
                  type="text"
                  aria-label="Vehicle Registration Plate"
                  disabled={!!activeShift}
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value.toUpperCase())}
                  placeholder="DL-01-AX-9942"
                  className="w-full h-12 min-h-[48px] pl-10 pr-3 rounded-xl bg-[#0a0e17] border border-[#434655]/50 font-headline font-bold tracking-wider text-sm text-white focus:outline-none focus:border-[#4cd7f6] disabled:opacity-60 transition uppercase"
                />
              </div>

              {/* Action Buttons: Side-by-Side 48px Touch Targets */}
              <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0">
                {!activeShift ? (
                  <button
                    type="button"
                    onClick={handleStartShift}
                    disabled={isStartingShift || !vehiclePlate.trim()}
                    className="h-12 min-h-[48px] px-5 rounded-xl bg-[#0f69dc] hover:bg-[#2563eb] text-white font-headline font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-[#0f69dc]/25 glow-blue disabled:opacity-50 active:scale-[0.98]"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Start Shift</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopShift}
                    className="h-12 min-h-[48px] px-5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-headline font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-red-950/60 active:scale-[0.98]"
                  >
                    <Square className="w-4 h-4 fill-white" />
                    <span>End Shift</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsCameraActive(!isCameraActive)}
                  className={`h-12 min-h-[48px] px-4 rounded-xl border text-xs sm:text-sm font-headline font-semibold flex items-center justify-center gap-2 transition active:scale-[0.98] ${
                    isCameraActive
                      ? "bg-[#262a34] border-[#434655]/55 text-[#dfe2ef] hover:bg-[#31353f]"
                      : "bg-[#007d55]/25 border-[#4edea3]/45 text-[#4edea3] hover:bg-[#007d55]/40"
                  }`}
                >
                  {isCameraActive ? (
                    <>
                      <VideoOff className="w-4 h-4 text-[#ffb4ab]" />
                      <span>Pause Cam</span>
                    </>
                  ) : (
                    <>
                      <Video className="w-4 h-4 text-[#4edea3]" />
                      <span>Resume Cam</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {shiftError && (
              <p className="text-xs text-[#ffb4ab] bg-[#93000a]/30 border border-red-500/35 rounded-xl px-3 py-2">
                {shiftError}
              </p>
            )}
          </div>

          {/* Cabin Alert Audio Card */}
          <div className="bg-[#1c1f29] border border-[#434655]/40 rounded-2xl p-3.5 sm:p-4 shadow-lg flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[#4cd7f6]" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8d90a0]">
                  Cabin Alert Audio (Female Voice + Siren)
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-[#4cd7f6] tabular-nums">
                {soundEnabled ? `${Math.round(alertVolume * 100)}%` : "Muted"}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="range"
                aria-label="Alert Volume"
                min="0"
                max="1"
                step="0.05"
                value={soundEnabled ? alertVolume : 0}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setAlertVolume(val);
                  if (val > 0 && !soundEnabled) setSoundEnabled(true);
                }}
                className="flex-1 h-10 accent-[#4cd7f6] cursor-pointer"
              />
              <button
                type="button"
                onClick={testAlarmBeep}
                className="min-h-[44px] px-4 rounded-xl bg-[#262a34] hover:bg-[#31353f] border border-[#434655]/50 text-[#dfe2ef] text-xs font-semibold flex items-center gap-1.5 shrink-0 transition active:scale-95"
              >
                <BellRing className="w-4 h-4 text-[#adc6ff]" />
                <span>{isTestingVoice ? "Playing..." : "Test Voice"}</span>
              </button>
            </div>
          </div>

          {/* Clinical Eye-Closure Rule Notice */}
          <div className="p-3.5 rounded-2xl bg-[#181b25] border border-[#0f69dc]/30 text-[#c3c6d7] text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 text-[#4cd7f6] mt-0.5" />
            <div className="leading-relaxed text-[11px] sm:text-xs">
              <span className="font-semibold text-white">
                Smart Eye-Closure Differentiation:
              </span>{" "}
              Normal blinks (<span className="font-mono text-[#4cd7f6]">100ms–350ms</span>) are
              automatically filtered. Emergency voice &amp; alarm triggers{" "}
              <strong className="text-white">only</strong> on sustained eye closure{" "}
              <span className="font-mono text-[#ffb4ab]">&ge; 2.0s</span> or excessive yawning (
              <span className="font-mono text-amber-400">&ge; 2.0s</span>).
            </div>
          </div>
        </section>

        {/* Right 5 Columns: Segmented Vitals Instrument Panel & Incident Timeline */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          {/* Tablet 2-Column Split / Desktop Vertical Stack */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-4">
            {/* Driver Vitals & Fatigue Index with 10-Segment LED Gauges */}
            <div className="bg-[#1c1f29] border border-[#434655]/40 rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#4cd7f6]" />
                  <h2 className="font-headline font-bold text-sm text-white">
                    Driver Vitals &amp; Fatigue Index
                  </h2>
                </div>
                <div className="flex flex-col items-end">
                  <span
                    className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full uppercase font-bold ${
                      !isCameraActive
                        ? "bg-[#262a34] text-[#8d90a0]"
                        : telemetry.stateLabel === "ALERT"
                        ? "bg-[#007d55]/35 text-[#4edea3] border border-[#4edea3]/30"
                        : telemetry.stateLabel === "BLINKING"
                        ? "bg-[#0f69dc]/25 text-[#4cd7f6] border border-[#4cd7f6]/30"
                        : telemetry.stateLabel === "DROWSY_PRECURSOR"
                        ? "bg-amber-500/20 text-amber-400 border border-amber-500/35"
                        : "bg-[#93000a] text-[#ffdad6] border border-red-500/50 animate-pulse"
                    }`}
                  >
                    {!isCameraActive ? "PAUSED" : telemetry.stateLabel}
                  </span>
                  <span className="text-[10px] font-mono text-[#8d90a0] mt-1 tabular-nums">
                    {telemetry.fps} FPS edge lock
                  </span>
                </div>
              </div>

              {/* 10-Segment LED Metric Gauges */}
              <div className="space-y-3.5">
                {/* EAR */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#c3c6d7]">
                      Eye Opening (EAR){" "}
                      <span className="text-[10px] text-[#8d90a0]">(&lt;0.22 closed)</span>
                    </span>
                    <span className="font-headline font-bold text-[#4edea3] tabular-nums">
                      {isCameraActive ? telemetry.ear.toFixed(2) : "--"}
                    </span>
                  </div>
                  <SegmentedGauge
                    activeCount={earSegments}
                    colorClass={
                      telemetry.ear < 0.22 ? "bg-red-500" : "bg-[#4edea3]"
                    }
                  />
                </div>

                {/* MAR */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#c3c6d7]">
                      Mouth Opening (MAR){" "}
                      <span className="text-[10px] text-[#8d90a0]">(&gt;0.65 yawn)</span>
                    </span>
                    <span className="font-headline font-bold text-[#4cd7f6] tabular-nums">
                      {isCameraActive ? telemetry.mar.toFixed(2) : "--"}
                    </span>
                  </div>
                  <SegmentedGauge
                    activeCount={marSegments}
                    colorClass={
                      telemetry.mar > 0.65 ? "bg-amber-400" : "bg-[#4cd7f6]"
                    }
                  />
                </div>

                {/* PERCLOS */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#c3c6d7]">PERCLOS (% Eye Closure)</span>
                    <span className="font-headline font-bold text-white tabular-nums">
                      {isCameraActive
                        ? `${(telemetry.perclos * 100).toFixed(1)}%`
                        : "--"}
                    </span>
                  </div>
                  <SegmentedGauge
                    activeCount={perclosSegments}
                    colorClass={
                      telemetry.perclos > 0.4 ? "bg-red-500" : "bg-[#adc6ff]"
                    }
                  />
                </div>

                {/* Normal Blinks Filtered Box */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#181b25] border border-[#434655]/30">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#0f69dc]/20 flex items-center justify-center text-[#4cd7f6]">
                      <Eye className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-white block">
                        Normal Blinks Filtered
                      </span>
                      <span className="text-[10px] text-[#8d90a0]">
                        Natural blinks suppressed (Zero false alarms)
                      </span>
                    </div>
                  </div>
                  <span className="font-headline font-bold text-base text-[#adc6ff] tabular-nums">
                    {telemetry.blinkCount}
                  </span>
                </div>
              </div>
            </div>

            {/* Verified Fatigue Incidents Timeline */}
            <div className="bg-[#1c1f29] border border-[#434655]/40 rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-headline font-bold text-sm text-white">
                  Verified Fatigue Incidents
                </h2>
                <span className="text-xs font-mono text-[#8d90a0]">
                  {eventHistory.length} Incident
                  {eventHistory.length !== 1 ? "s" : ""}
                </span>
              </div>

              {eventHistory.length === 0 ? (
                <div className="flex-1 min-h-[140px] flex flex-col items-center justify-center text-[#8d90a0] text-xs text-center bg-[#181b25] border border-dashed border-[#434655]/45 rounded-xl p-4">
                  <CheckCircle className="w-7 h-7 text-[#4edea3]/50 mb-2" />
                  <p className="text-[#dfe2ef] font-medium">
                    No verified fatigue events recorded.
                  </p>
                  <p className="text-[11px] text-[#8d90a0] mt-0.5">
                    Driver is vigilant and focused.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {eventHistory.map((evt, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#181b25] border border-[#434655]/30 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            evt.type === "microsleep"
                              ? "bg-red-500 animate-pulse"
                              : "bg-amber-400"
                          }`}
                        />
                        <span className="font-semibold capitalize text-white truncate">
                          {evt.type === "microsleep"
                            ? "Microsleep (> 2.0s)"
                            : evt.type}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[#c3c6d7] text-[11px] shrink-0 ml-2">
                        <span>PERCLOS {(evt.perclos * 100).toFixed(0)}%</span>
                        <span className="text-[#8d90a0]">{evt.timestamp}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Instant Audio-Visual Alert Overlay */}
      <AlertOverlay
        isAlerting={isAlerting}
        eventType={currentAlertEventType}
        perclosScore={currentPerclos}
        soundEnabled={soundEnabled}
        volume={alertVolume}
        onChangeVolume={(vol) => setAlertVolume(vol)}
        onToggleSound={() => setSoundEnabled(!soundEnabled)}
        onDismiss={handleClearAlert}
      />
    </div>
  );
}
