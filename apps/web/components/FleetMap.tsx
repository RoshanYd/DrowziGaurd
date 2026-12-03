"use client";

import { useState } from "react";
import { Navigation, Truck, Layers } from "lucide-react";
import { FatigueEvent } from "@/types/database";

export interface FleetVehicle {
  shiftId: string;
  driverId: string;
  driverName: string;
  vehiclePlate: string;
  status: "active" | "alert" | "critical";
  lastEvent?: FatigueEvent;
  perclos: number;
  lat: number;
  lng: number;
  speedKmH: number;
  shiftStartTime: string;
}

interface FleetMapProps {
  vehicles: FleetVehicle[];
  selectedVehicleId: string | null;
  onSelectVehicle: (shiftId: string) => void;
}

export default function FleetMap({
  vehicles,
  selectedVehicleId,
  onSelectVehicle,
}: FleetMapProps) {
  const [mapLayer, setMapLayer] = useState<"dark" | "radar">("radar");

  const mapCenter = { lat: 28.6139, lng: 77.2090 };

  const toSvgCoords = (lat: number, lng: number) => {
    const latSpan = 0.12;
    const lngSpan = 0.16;
    const x = ((lng - (mapCenter.lng - lngSpan / 2)) / lngSpan) * 100;
    const y = ((mapCenter.lat + latSpan / 2 - lat) / latSpan) * 100;
    return {
      x: Math.max(10, Math.min(90, x)),
      y: Math.max(14, Math.min(82, y)),
    };
  };

  return (
    <div className="relative w-full h-[440px] sm:h-[480px] rounded-2xl overflow-hidden bg-[#181b25] border border-[#434655]/45 shadow-2xl flex flex-col">
      {/* Top Radar Header */}
      <div className="px-4 py-3 border-b border-[#434655]/35 bg-[#181b25]/95 flex flex-wrap items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#4cd7f6] animate-pulse" />
          <div>
            <h3 className="font-headline text-sm font-bold text-white leading-tight flex items-center gap-1.5">
              <span>Tactical Fleet Radar</span>
              <span className="font-mono text-[11px] text-[#4cd7f6]">
                ({vehicles.length} Units)
              </span>
            </h3>
            <p className="text-[11px] text-[#8d90a0] hidden sm:block">
              Select a vehicle pin to inspect live cockpit metrics
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMapLayer(mapLayer === "radar" ? "dark" : "radar")}
          className="px-3 py-1.5 rounded-lg bg-[#0a0e17] border border-[#434655]/45 text-xs font-medium text-[#dfe2ef] hover:bg-[#262a34] flex items-center gap-1.5 transition"
        >
          <Layers className="w-3.5 h-3.5 text-[#4cd7f6]" />
          <span>{mapLayer === "radar" ? "Radar Sweep" : "Grid Only"}</span>
        </button>
      </div>

      {/* SVG Interactive Map Canvas */}
      <div className="relative flex-1 w-full bg-[#0a0e17] overflow-hidden select-none">
        <svg
          className="w-full h-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern
              id="grid-pattern"
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 10 0 L 0 0 0 10"
                fill="none"
                stroke="rgba(67, 70, 85, 0.25)"
                strokeWidth="0.25"
              />
            </pattern>
            <radialGradient id="radar-sweep-grad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(76, 215, 246, 0.16)" />
              <stop offset="100%" stopColor="rgba(10, 14, 23, 0)" />
            </radialGradient>
          </defs>

          <rect width="100" height="100" fill="url(#grid-pattern)" />

          {/* Route Corridors */}
          <g
            stroke="rgba(67, 70, 85, 0.45)"
            strokeWidth="0.45"
            strokeDasharray="1.2,1.2"
            fill="none"
          >
            <path d="M 8 22 Q 42 36 92 26" />
            <path d="M 18 78 Q 52 60 88 82" />
            <path d="M 50 6 L 50 94" stroke="rgba(76, 215, 246, 0.2)" strokeWidth="0.6" />
            <path d="M 6 50 L 94 50" stroke="rgba(76, 215, 246, 0.2)" strokeWidth="0.6" />
          </g>

          {/* Concentric Radar Rings */}
          <g transform="translate(50, 50)">
            <circle cx="0" cy="0" r="14" fill="none" stroke="rgba(141, 144, 160, 0.2)" strokeDasharray="1.5 1.5" strokeWidth="0.25" />
            <circle cx="0" cy="0" r="28" fill="none" stroke="rgba(141, 144, 160, 0.16)" strokeWidth="0.25" />
            <circle cx="0" cy="0" r="42" fill="none" stroke="rgba(76, 215, 246, 0.22)" strokeDasharray="2 2" strokeWidth="0.25" />

            {mapLayer === "radar" && (
              <path d="M 0 0 L 34 -22 A 40 40 0 0 1 40 0 Z" fill="url(#radar-sweep-grad)">
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  from="0 0 0"
                  to="360 0 0"
                  dur="8s"
                  repeatCount="indefinite"
                />
              </path>
            )}
          </g>

          {/* Vehicle Markers */}
          {vehicles.map((v) => {
            const { x, y } = toSvgCoords(v.lat, v.lng);
            const isSelected = selectedVehicleId === v.shiftId;
            const isCritical = v.status === "critical";
            const isAlert = v.status === "alert";

            const pinColor = isCritical
              ? "#ef4444"
              : isAlert
              ? "#4cd7f6"
              : "#4edea3";

            return (
              <g
                key={v.shiftId}
                className="cursor-pointer"
                onClick={() => onSelectVehicle(v.shiftId)}
              >
                {(isCritical || isAlert || isSelected) && (
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? "4.2" : "3.2"}
                    fill="none"
                    stroke={pinColor}
                    strokeWidth="0.4"
                    opacity="0.8"
                    className="animate-ping"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? "2.3" : "1.8"}
                  fill={pinColor}
                  stroke="#0a0e17"
                  strokeWidth="0.45"
                />
                <text
                  x={x}
                  y={y - 3.2}
                  textAnchor="middle"
                  fill={isSelected ? "#ffffff" : "#c3c6d7"}
                  fontSize="2.2"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {v.vehiclePlate}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Selected Vehicle HUD Card */}
        {selectedVehicleId && (() => {
          const v = vehicles.find((item) => item.shiftId === selectedVehicleId);
          if (!v) return null;
          return (
            <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-80 bg-[#1c1f29]/95 border border-[#434655]/60 backdrop-blur-xl rounded-xl p-3.5 shadow-2xl animate-fade-in-up">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#adc6ff]" />
                  <span className="font-headline font-bold text-sm text-white">
                    {v.vehiclePlate}
                  </span>
                </div>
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
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-[#0a0e17] p-2">
                  <span className="text-[10px] text-[#8d90a0] block">Driver</span>
                  <span className="text-xs font-medium text-white truncate block">
                    {v.driverName}
                  </span>
                </div>
                <div className="rounded-lg bg-[#0a0e17] p-2 text-center">
                  <span className="text-[10px] text-[#8d90a0] block">PERCLOS</span>
                  <span
                    className={`text-xs font-mono font-bold ${
                      v.perclos > 0.35 ? "text-[#ffb4ab]" : "text-[#4edea3]"
                    }`}
                  >
                    {(v.perclos * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="rounded-lg bg-[#0a0e17] p-2 text-center">
                  <span className="text-[10px] text-[#8d90a0] block">Speed</span>
                  <span className="text-xs font-mono text-white">
                    {v.speedKmH} km/h
                  </span>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Bottom Legend Bar */}
      <div className="px-4 py-2 border-t border-[#434655]/35 bg-[#181b25] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8d90a0]">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-[#4edea3]">
            <span className="w-2 h-2 rounded-full bg-[#4edea3]" /> Normal
          </span>
          <span className="flex items-center gap-1.5 text-[#4cd7f6]">
            <span className="w-2 h-2 rounded-full bg-[#4cd7f6]" /> Yawn Alert
          </span>
          <span className="flex items-center gap-1.5 text-[#ffb4ab]">
            <span className="w-2 h-2 rounded-full bg-red-500" /> Critical
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#8d90a0]">
          <Navigation className="w-3 h-3 text-[#adc6ff]" />
          <span>Realtime WebSocket &bull; &lt;50ms</span>
        </div>
      </div>
    </div>
  );
}
