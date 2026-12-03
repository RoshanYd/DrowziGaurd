"use client";

import { useEffect, useRef, useCallback } from "react";
import { AlertTriangle, BellOff, Volume2, VolumeX, Volume1 } from "lucide-react";
import { FatigueEventType } from "@/types/database";
import { playAlertChime, speakAlertVoice, stopAlertVoice } from "@/lib/speech";

interface AlertOverlayProps {
  isAlerting: boolean;
  eventType: FatigueEventType | null;
  perclosScore: number;
  onDismiss?: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  volume?: number; // 0.0 to 1.0
  onChangeVolume?: (vol: number) => void;
}

export default function AlertOverlay({
  isAlerting,
  eventType,
  perclosScore,
  onDismiss,
  soundEnabled = true,
  onToggleSound,
  volume = 0.8,
  onChangeVolume,
}: AlertOverlayProps) {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Pre-warm SpeechSynthesis voices
  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);

  // Initialize Web Audio API
  const initAudio = useCallback(() => {
    if (!audioCtxRef.current && typeof window !== "undefined") {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
  }, []);

  // Synchronized Alert Loop: Dual-Tone Warning Chime + Trained Female Voice
  useEffect(() => {
    if (!isAlerting || !soundEnabled || volume <= 0) {
      stopAlertVoice();
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    initAudio();

    const triggerCycle = () => {
      if (audioCtxRef.current) {
        playAlertChime(audioCtxRef.current, volume);
      }
      // Speak "Warning! Be alert!" with trained female voice offset right after the chime
      setTimeout(() => {
        speakAlertVoice("Warning! Be alert!", volume);
      }, 150);
    };

    triggerCycle();
    intervalRef.current = setInterval(triggerCycle, 1800);

    return () => {
      stopAlertVoice();
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isAlerting, soundEnabled, volume, initAudio]);

  if (!isAlerting) return null;

  const eventLabel =
    eventType === "microsleep"
      ? "DROWSINESS DETECTED — EYES CLOSED!"
      : eventType === "yawn"
      ? "FATIGUE DETECTED — EXCESSIVE YAWNING!"
      : "DRIVER DISTRACTION DETECTED!";

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-auto flex items-center justify-center p-4 transition-all duration-200 animate-flash-red"
      style={{
        backgroundColor: "rgba(185, 28, 28, 0.42)",
        backdropFilter: "blur(10px)",
      }}
    >
      <div className="relative w-full max-w-lg bg-[#0a0e17]/96 border-2 border-red-500 rounded-2xl shadow-2xl shadow-red-950/90 p-5 sm:p-8 text-center glow-red">
        {/* Pulsing hazard icon */}
        <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-red-500/20 border-2 border-red-500 flex items-center justify-center mb-3 sm:mb-4 animate-bounce">
          <AlertTriangle className="w-9 h-9 sm:w-12 sm:h-12 text-red-500" />
        </div>

        {/* Alarm Title */}
        <h2 className="font-headline text-xl sm:text-2xl md:text-3xl font-bold tracking-wide text-[#ffb4ab] uppercase mb-2 animate-pulse-alert">
          {eventLabel}
        </h2>

        <p className="text-[#c3c6d7] text-xs sm:text-sm mb-4 leading-relaxed">
          Immediate attention required. Please keep your eyes on the road or pull over safely.
        </p>

        {/* PERCLOS & Telemetry HUD */}
        <div className="grid grid-cols-2 gap-3 bg-[#181b25] border border-[#434655]/50 rounded-xl p-3 mb-4">
          <div className="text-left">
            <span className="text-[10px] text-[#8d90a0] uppercase tracking-wider block">
              PERCLOS Index
            </span>
            <span className="text-base sm:text-lg font-mono font-bold text-[#ffb4ab] tabular-nums">
              {(perclosScore * 100).toFixed(1)}%
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-[#8d90a0] uppercase tracking-wider block">
              Alert Latency
            </span>
            <span className="text-base sm:text-lg font-mono font-bold text-[#4edea3]">
              &lt; 10ms (Edge)
            </span>
          </div>
        </div>

        {/* Volume Adjustment Control Inside Alert Modal */}
        <div className="bg-[#181b25] border border-[#434655]/50 rounded-xl p-3 mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#dfe2ef]">
            {volume === 0 || !soundEnabled ? (
              <VolumeX className="w-4 h-4 text-[#ffb4ab] shrink-0" />
            ) : volume < 0.5 ? (
              <Volume1 className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#4edea3] shrink-0" />
            )}
            <span className="text-[11px] sm:text-xs">
              Alarm Volume: {soundEnabled ? `${Math.round(volume * 100)}%` : "Muted"}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-[180px]">
            <input
              type="range"
              aria-label="Alarm Volume"
              min="0"
              max="1"
              step="0.05"
              value={soundEnabled ? volume : 0}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                if (onChangeVolume) onChangeVolume(val);
                if (val > 0 && !soundEnabled && onToggleSound) {
                  onToggleSound();
                }
              }}
              className="w-full accent-[#4cd7f6] cursor-pointer h-2 bg-[#0a0e17] rounded-lg"
            />
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3">
          {onToggleSound && (
            <button
              type="button"
              onClick={onToggleSound}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl border border-[#434655]/55 bg-[#1c1f29] hover:bg-[#262a34] text-[#dfe2ef] text-xs font-medium flex items-center justify-center gap-2 transition"
            >
              {soundEnabled ? (
                <>
                  <VolumeX className="w-4 h-4 text-amber-400" /> Mute Voice &amp; Siren
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-[#4edea3]" /> Unmute Voice &amp; Siren
                </>
              )}
            </button>
          )}

          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-headline font-bold text-xs tracking-wide shadow-lg shadow-red-900/50 flex items-center justify-center gap-2 transition"
            >
              <BellOff className="w-4 h-4" /> Acknowledge &amp; Dismiss
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
