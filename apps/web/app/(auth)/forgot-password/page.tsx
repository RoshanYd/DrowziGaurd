"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Mail,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  KeyRound,
} from "lucide-react";
import { createEmailFlowClient } from "@/lib/supabase/client";
import BrandLogo from "@/components/BrandLogo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldown > 0) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      const emailAuthClient = createEmailFlowClient();
      const { error } = await emailAuthClient.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        {
          redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password`,
        }
      );

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      setSent(true);
      setCooldown(60);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to send recovery email."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f131c] text-[#dfe2ef] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 tactical-grid-bg opacity-35" />
      <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-80 h-56 bg-[#0f69dc]/18 blur-[110px] rounded-full" />

      <div className="w-full max-w-md relative z-10 flex flex-col gap-3">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs text-[#c3c6d7] hover:text-white transition self-start px-2 py-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
        </Link>

        <div className="w-full bg-[#1c1f29]/95 border border-[#434655]/50 rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-3">
              <BrandLogo size="lg" />
            </div>
            <h1 className="font-headline text-2xl font-bold text-white flex items-center justify-center gap-2">
              <KeyRound className="w-5 h-5 text-[#4cd7f6]" /> Reset Password
            </h1>
            <p className="text-xs text-[#8d90a0] mt-1">
              Enter your registered email to receive a one-time recovery link
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#93000a]/35 border border-red-500/40 text-[#ffdad6] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {sent ? (
            <div className="text-center space-y-4">
              <div className="p-4 rounded-xl bg-[#007d55]/25 border border-[#4edea3]/40 text-xs text-[#dfe2ef] leading-relaxed">
                <CheckCircle2 className="w-7 h-7 text-[#4edea3] mx-auto mb-2" />
                <p className="font-semibold text-white mb-1">Recovery Link Dispatched</p>
                <p className="text-[#c3c6d7]">
                  If an account exists for{" "}
                  <span className="font-mono text-[#4cd7f6]">{email}</span>, a secure
                  password reset link has been sent. Please check your inbox and spam
                  folder.
                </p>
              </div>

              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={handleResetRequest}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#262a34] hover:bg-[#31353f] border border-[#434655]/50 text-xs font-semibold text-white disabled:opacity-50 transition"
              >
                {cooldown > 0
                  ? `Resend available in ${cooldown}s`
                  : "Send Reset Link Again"}
              </button>
            </div>
          ) : (
            <form onSubmit={handleResetRequest} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#c3c6d7] block mb-1.5">
                  Account Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d90a0]" />
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="driver@fleetops.com"
                    className="w-full h-11 min-h-[44px] bg-[#0a0e17] border border-[#434655]/45 rounded-xl pl-10 pr-3 text-xs text-white placeholder-[#8d90a0] focus:outline-none focus:border-[#4cd7f6]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !email.trim()}
                className="w-full min-h-[46px] py-2.5 rounded-xl bg-[#0f69dc] hover:bg-[#2563eb] text-white font-headline text-xs sm:text-sm font-bold tracking-wide transition shadow-lg shadow-[#0f69dc]/30 glow-blue disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {loading ? "Sending Recovery Link..." : "Send Password Reset Link"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
