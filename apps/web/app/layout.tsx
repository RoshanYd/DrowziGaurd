import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DrowsiGuard — Real-Time Driver Fatigue Monitor",
  description:
    "AI-powered drowsiness detection system using edge computing and real-time facial analysis to keep drivers safe on the road.",
  keywords: [
    "drowsiness detection",
    "driver safety",
    "fatigue monitoring",
    "AI",
    "real-time",
    "fleet management",
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <head>
        <script src="/env-shim.js" />
        <meta name="theme-color" content="#0f131c" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" type="image/png" href="/logo.png" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/logo.png" />
      </head>
      <body className="min-h-full flex flex-col bg-[#0f131c] text-[#dfe2ef]">
        {children}
      </body>
    </html>
  );
}
