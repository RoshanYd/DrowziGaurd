import Link from "next/link";

function ShieldIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function EyeIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function TruckIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
      <path d="M15 18H9" />
      <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
      <circle cx="17" cy="18" r="2" />
      <circle cx="7" cy="18" r="2" />
    </svg>
  );
}

function ArrowRightIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function VideoIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" />
      <rect x="2" y="6" width="14" height="12" rx="2" />
    </svg>
  );
}

function RadioIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="2" />
      <path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14" />
    </svg>
  );
}

function FileTextIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </svg>
  );
}

function LogInIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" x2="3" y1="12" y2="12" />
    </svg>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0f131c] text-[#dfe2ef] flex flex-col selection:bg-[#0f69dc] selection:text-white">
      {/* Top Glassmorphic ADAS Navigation Bar */}
      <header className="sticky top-0 w-full z-50 bg-[#0f131c]/85 backdrop-blur-xl border-b border-[#434655]/35 pt-safe">
        <div className="h-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-2">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-[#0f69dc] to-[#4cd7f6] p-[1px] shadow-lg shadow-[#0f69dc]/25 shrink-0">
              <div className="w-full h-full bg-[#0a0e17] rounded-[11px] flex items-center justify-center">
                <ShieldIcon className="w-4 h-4 sm:w-5 sm:h-5 text-[#adc6ff]" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-headline font-bold text-base sm:text-lg tracking-tight text-white truncate">
                  DrowsiGuard
                </span>
                <span className="hidden xs:inline-block text-[10px] uppercase font-mono font-semibold px-2 py-0.5 rounded-full bg-[#262a34] text-[#4cd7f6] border border-[#4cd7f6]/25">
                  Edge AI 2.0
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-[#c3c6d7]/75 truncate hidden sm:block">
                Real-Time ADAS Fatigue Monitor
              </p>
            </div>
          </Link>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/login"
              className="hidden md:inline-flex px-3.5 py-2 rounded-xl text-[#c3c6d7] hover:text-white hover:bg-[#262a34] text-xs font-semibold items-center gap-1.5 transition"
            >
              <LogInIcon className="w-3.5 h-3.5" /> Sign In
            </Link>
            <Link
              href="/driver"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-xl border border-[#434655]/50 bg-[#1c1f29] hover:bg-[#262a34] text-[#dfe2ef] text-xs font-semibold items-center gap-1.5 transition"
            >
              <EyeIcon className="w-3.5 h-3.5 text-[#4cd7f6]" /> Driver Cabin
            </Link>
            <Link
              href="/manager"
              className="px-3.5 sm:px-4 py-2 min-h-[40px] rounded-xl bg-[#0f69dc] hover:bg-[#2563eb] text-[#ecf0ff] text-xs font-semibold flex items-center gap-1.5 transition shadow-lg shadow-[#0f69dc]/30 glow-blue"
            >
              <TruckIcon className="w-3.5 h-3.5" />
              <span>Fleet Radar</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        {/* Hero Section with Asymmetric 12-Col Layout & Live Cockpit Preview */}
        <section className="relative w-full overflow-hidden py-10 sm:py-16 lg:py-24">
          {/* Subtle Tactical Grid & Ambient Radial Glows */}
          <div className="pointer-events-none absolute inset-0 tactical-grid-bg opacity-45" />
          <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-[#0f69dc]/20 blur-[120px]" />
          <div className="pointer-events-none absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-[#4cd7f6]/10 blur-[100px]" />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left 7 Columns: Headline, Copy & Ergonomic CTAs */}
              <div className="flex flex-col items-start gap-5 sm:gap-6 lg:col-span-7 text-left">
                <div className="inline-flex items-center gap-2.5 rounded-full bg-[#262a34]/90 border border-[#4cd7f6]/25 px-3.5 py-1.5 shadow-lg backdrop-blur-md">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#4edea3]" />
                  <span className="font-mono text-[11px] sm:text-xs font-medium tracking-wide text-[#4cd7f6]">
                    MediaPipe 468 Mesh + Quantized ONNX • 60 FPS Edge
                  </span>
                </div>

                <h1 className="font-headline text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight text-white">
                  Sub-10ms Edge AI for{" "}
                  <span className="gradient-text">Driver Fatigue Detection</span>
                </h1>

                <p className="max-w-2xl text-sm sm:text-base lg:text-lg leading-relaxed text-[#c3c6d7]">
                  Zero-latency in-cabin drowsiness monitoring powered by client-side neural inference.
                  Track clinical PERCLOS metrics at 60 FPS and dispatch voice &amp; radar interventions
                  in 2.0 seconds before microsleep occurs.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto pt-1">
                  <Link
                    href="/driver"
                    className="min-h-[48px] px-6 py-3.5 rounded-xl bg-[#0f69dc] hover:bg-[#2563eb] text-white font-headline text-sm font-semibold flex items-center justify-center gap-2.5 shadow-xl shadow-[#0f69dc]/30 transition-all hover:-translate-y-0.5 glow-blue"
                  >
                    <VideoIcon className="w-4 h-4" />
                    <span>Launch Driver Cabin</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/manager"
                    className="min-h-[48px] px-6 py-3.5 rounded-xl bg-[#262a34]/85 hover:bg-[#31353f] border border-[#434655]/60 text-[#4cd7f6] font-headline text-sm font-semibold flex items-center justify-center gap-2.5 transition-all hover:-translate-y-0.5"
                  >
                    <RadioIcon className="w-4 h-4" />
                    <span>Open Fleet Radar</span>
                  </Link>
                </div>

                {/* Mobile quick sign-in link */}
                <div className="flex items-center gap-4 pt-1 text-xs text-[#8d90a0]">
                  <Link href="/login" className="hover:text-[#adc6ff] transition flex items-center gap-1.5">
                    <LogInIcon className="w-3.5 h-3.5" /> Sign in to operator portal
                  </Link>
                  <span>&bull;</span>
                  <span>100% browser-side privacy</span>
                </div>
              </div>

              {/* Right 5 Columns: Live Simulated Cockpit Preview Card */}
              <div className="lg:col-span-5">
                <div className="relative overflow-hidden rounded-2xl bg-[#1c1f29]/95 border border-[#434655]/45 p-3 sm:p-4 shadow-2xl backdrop-blur-xl">
                  {/* Top HUD Header */}
                  <div className="mb-3 flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#4edea3] animate-pulse" />
                      <span className="font-mono text-xs font-semibold tracking-wider text-[#dfe2ef]">
                        CAM_01 // CABIN_IR
                      </span>
                    </div>
                    <span className="rounded-md bg-[#0a0e17] border border-[#434655]/40 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#4cd7f6]">
                      60.0 FPS
                    </span>
                  </div>

                  {/* Simulated ADAS Reticle Viewport */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#0a0e17] border border-[#434655]/35 flex flex-col justify-between p-3">
                    {/* Subtle scanline grid */}
                    <div className="pointer-events-none absolute inset-0 tactical-grid-bg opacity-35" />

                    {/* Top corner status */}
                    <div className="relative z-10 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0f131c]/90 border border-[#4edea3]/30 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#4edea3]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#4edea3]" />
                        ALERT // VIGILANT
                      </span>
                      <span className="font-mono text-[10px] text-[#8d90a0]">468 LANDMARKS</span>
                    </div>

                    {/* Central Reticle & Eye Tracking Nodes SVG */}
                    <svg
                      className="pointer-events-none relative z-10 mx-auto w-full max-w-[260px] h-auto"
                      fill="none"
                      viewBox="0 0 320 170"
                    >
                      {/* Corner Reticle Brackets */}
                      <path d="M70 30 L90 30 M70 30 L70 50" stroke="#4cd7f6" strokeWidth="1.75" opacity="0.85" />
                      <path d="M250 30 L230 30 M250 30 L250 50" stroke="#4cd7f6" strokeWidth="1.75" opacity="0.85" />
                      <path d="M70 140 L90 140 M70 140 L70 120" stroke="#4cd7f6" strokeWidth="1.75" opacity="0.85" />
                      <path d="M250 140 L230 140 M250 140 L250 120" stroke="#4cd7f6" strokeWidth="1.75" opacity="0.85" />

                      {/* Face Halo Oval */}
                      <ellipse
                        cx="160"
                        cy="85"
                        rx="56"
                        ry="68"
                        stroke="#adc6ff"
                        strokeOpacity="0.28"
                        strokeWidth="1.25"
                        strokeDasharray="4 4"
                      />

                      {/* Bilateral Eye Tracking Contours */}
                      <ellipse
                        cx="134"
                        cy="72"
                        rx="15"
                        ry="8"
                        stroke="#4edea3"
                        strokeDasharray="3 2"
                        strokeWidth="1.5"
                      />
                      <ellipse
                        cx="186"
                        cy="72"
                        rx="15"
                        ry="8"
                        stroke="#4edea3"
                        strokeDasharray="3 2"
                        strokeWidth="1.5"
                      />
                      <circle cx="134" cy="72" r="2.75" fill="#4cd7f6" />
                      <circle cx="186" cy="72" r="2.75" fill="#4cd7f6" />

                      {/* Mouth Landmark Curve */}
                      <path d="M142 114 Q160 122 178 114" stroke="#adc6ff" strokeWidth="1.4" opacity="0.7" />
                      <circle cx="142" cy="114" r="1.8" fill="#adc6ff" />
                      <circle cx="178" cy="114" r="1.8" fill="#adc6ff" />
                    </svg>

                    {/* High-Contrast Docked Telemetry Pills */}
                    <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 rounded-lg bg-[#181b25]/95 border border-[#434655]/45 px-2.5 py-1.5">
                          <span className="h-2 w-2 rounded-full bg-[#4edea3]" />
                          <span className="font-mono text-[11px] font-semibold text-white">EAR 0.34</span>
                        </div>
                        <div className="flex items-center gap-1.5 rounded-lg bg-[#181b25]/95 border border-[#434655]/45 px-2.5 py-1.5">
                          <span className="h-2 w-2 rounded-full bg-[#4cd7f6]" />
                          <span className="font-mono text-[11px] font-semibold text-white">PERCLOS 4%</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-lg bg-[#181b25]/95 border border-[#4edea3]/30 px-2.5 py-1.5">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-[#4edea3]" />
                        <span className="font-mono text-[11px] font-medium text-[#4edea3]">
                          Voice Alert Ready
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Deterministic 4-Stage Inference Pipeline */}
        <section className="w-full bg-[#181b25]/80 border-y border-[#434655]/30 py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="mb-10 flex flex-col gap-1.5">
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#4cd7f6]">
                EDGE PROCESSING TOPOLOGY
              </span>
              <h2 className="font-headline text-2xl sm:text-3xl font-bold text-white">
                Deterministic 4-Stage Inference Pipeline
              </h2>
            </div>

            <div className="flex flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:gap-2.5">
              {/* Stage 01 */}
              <div className="flex flex-1 flex-col justify-between rounded-2xl bg-[#1c1f29] border border-[#434655]/35 p-5 sm:p-6 shadow-lg transition-transform hover:-translate-y-0.5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#adc6ff]">01</span>
                  <span className="rounded-md bg-[#262a34] px-2.5 py-1 font-mono text-xs font-semibold text-[#4edea3]">
                    0ms
                  </span>
                </div>
                <h3 className="font-headline text-lg font-bold text-white">WebRTC Capture</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#c3c6d7]">
                  Zero-copy 60 FPS video stream captured inside browser memory. No raw frames ever leave the cabin.
                </p>
              </div>

              <div className="flex items-center justify-center text-[#8d90a0]/50 py-1 lg:py-0">
                <ArrowRightIcon className="w-5 h-5 rotate-90 lg:rotate-0" />
              </div>

              {/* Stage 02 */}
              <div className="flex flex-1 flex-col justify-between rounded-2xl bg-[#1c1f29] border border-[#434655]/35 p-5 sm:p-6 shadow-lg transition-transform hover:-translate-y-0.5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#adc6ff]">02</span>
                  <span className="rounded-md bg-[#262a34] px-2.5 py-1 font-mono text-xs font-semibold text-[#4cd7f6]">
                    WASM
                  </span>
                </div>
                <h3 className="font-headline text-lg font-bold text-white">MediaPipe 468 Mesh</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#c3c6d7]">
                  Sub-pixel facial landmark extraction computing bilateral EAR and Mouth Aspect Ratio (MAR).
                </p>
              </div>

              <div className="flex items-center justify-center text-[#8d90a0]/50 py-1 lg:py-0">
                <ArrowRightIcon className="w-5 h-5 rotate-90 lg:rotate-0" />
              </div>

              {/* Stage 03 */}
              <div className="flex flex-1 flex-col justify-between rounded-2xl bg-[#1c1f29] border border-[#434655]/35 p-5 sm:p-6 shadow-lg transition-transform hover:-translate-y-0.5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#adc6ff]">03</span>
                  <span className="rounded-md bg-[#262a34] px-2.5 py-1 font-mono text-xs font-semibold text-[#4edea3]">
                    &lt;10ms
                  </span>
                </div>
                <h3 className="font-headline text-lg font-bold text-white">Bidirectional LSTM</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#c3c6d7]">
                  Quantized ONNX temporal model separating healthy 100–350ms blinks from 2.0s microsleep onset.
                </p>
              </div>

              <div className="flex items-center justify-center text-[#8d90a0]/50 py-1 lg:py-0">
                <ArrowRightIcon className="w-5 h-5 rotate-90 lg:rotate-0" />
              </div>

              {/* Stage 04 */}
              <div className="flex flex-1 flex-col justify-between rounded-2xl bg-[#1c1f29] border border-[#434655]/35 p-5 sm:p-6 shadow-lg transition-transform hover:-translate-y-0.5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#adc6ff]">04</span>
                  <span className="rounded-md bg-[#262a34] px-2.5 py-1 font-mono text-xs font-semibold text-[#4cd7f6]">
                    &lt;50ms
                  </span>
                </div>
                <h3 className="font-headline text-lg font-bold text-white">Voice &amp; Radar Alert</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#c3c6d7]">
                  Instant &ldquo;Warning! Be alert!&rdquo; cabin voice + chime synced with live Supabase Fleet Radar.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Enterprise Capabilities Grid */}
        <section className="w-full py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="mb-10 flex flex-col gap-1.5">
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#4cd7f6]">
                ENTERPRISE CAPABILITIES
              </span>
              <h2 className="font-headline text-2xl sm:text-3xl font-bold text-white">
                Engineered for Commercial Fleet Safety
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {/* Card 1 */}
              <div className="group relative overflow-hidden rounded-2xl bg-[#1c1f29]/90 border border-[#434655]/35 p-6 sm:p-8 shadow-xl transition-all hover:bg-[#262a34]/90">
                <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#0f69dc]/20 blur-2xl" />
                <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#262a34] text-[#adc6ff] shadow-md">
                  <EyeIcon className="w-6 h-6" />
                </div>
                <h3 className="font-headline text-lg sm:text-xl font-bold text-white">
                  PERCLOS Clinical Standard
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#c3c6d7]">
                  NHTSA-aligned Percentage of Eyelid Closure over time with high-precision wall-clock tracking to eliminate false alarms.
                </p>
              </div>

              {/* Card 2 */}
              <div className="group relative overflow-hidden rounded-2xl bg-[#1c1f29]/90 border border-[#434655]/35 p-6 sm:p-8 shadow-xl transition-all hover:bg-[#262a34]/90">
                <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#4cd7f6]/15 blur-2xl" />
                <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#262a34] text-[#4cd7f6] shadow-md">
                  <RadioIcon className="w-6 h-6" />
                </div>
                <h3 className="font-headline text-lg sm:text-xl font-bold text-white">
                  Supabase Realtime Radar
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#c3c6d7]">
                  Row-Level Security protects driver identity while WebSocket streams deliver live fatigue coordinates to dispatchers.
                </p>
              </div>

              {/* Card 3 */}
              <div className="group relative overflow-hidden rounded-2xl bg-[#1c1f29]/90 border border-[#434655]/35 p-6 sm:p-8 shadow-xl transition-all hover:bg-[#262a34]/90 sm:col-span-2 lg:col-span-1">
                <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#4edea3]/15 blur-2xl" />
                <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#262a34] text-[#4edea3] shadow-md">
                  <FileTextIcon className="w-6 h-6" />
                </div>
                <h3 className="font-headline text-lg sm:text-xl font-bold text-white">
                  FastAPI Compliance PDF
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#c3c6d7]">
                  Asynchronous Python analytics compute driver fatigue risk scores and export DOT-ready safety compliance reports.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full bg-[#181b25] border-t border-[#434655]/35 py-7 px-4 sm:px-6 lg:px-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8d90a0]">
          <p>&copy; 2026 DrowsiGuard ADAS Systems. Built for zero-fatigue transit.</p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/driver" className="hover:text-[#dfe2ef] transition">
              Driver Cabin
            </Link>
            <Link href="/manager" className="hover:text-[#dfe2ef] transition">
              Fleet Radar
            </Link>
            <Link href="/login" className="hover:text-[#dfe2ef] transition">
              Sign In
            </Link>
            <span className="inline-flex items-center gap-1.5 font-mono text-[#4edea3]">
              <span className="w-2 h-2 rounded-full bg-[#4edea3]" /> Edge System Ready
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
