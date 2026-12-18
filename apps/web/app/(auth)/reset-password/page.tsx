"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Check,
  X,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import BrandLogo from "@/components/BrandLogo";

function PasswordRule({ met, text }: { met: boolean; text: string }) {
  return (
    <div
      className={`flex items-center gap-1.5 text-[11px] ${
        met ? "text-[#4edea3]" : "text-[#8d90a0]"
      }`}
    >
      {met ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0 opacity-60" />}
      <span>{text}</span>
    </div>
  );
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasValidSession, setHasValidSession] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const isStrong = hasMinLength && hasUpper && hasLower && hasNumOrSymbol;

  useEffect(() => {
    async function verifyRecoverySession() {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        setHasValidSession(Boolean(user));
      } finally {
        setCheckingSession(false);
      }
    }
    verifyRecoverySession();
  }, []);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isStrong) {
      setErrorMsg("Password does not meet all security requirements.");
      return;
    }
    if (!passwordsMatch) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      setSuccess(true);
      await supabase.auth.signOut();
      setTimeout(() => {
        router.replace("/login?status=password-updated");
      }, 1500);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update password."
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
              <ShieldCheck className="w-5 h-5 text-[#4edea3]" /> Set New Password
            </h1>
            <p className="text-xs text-[#8d90a0] mt-1">
              Choose a strong password for your DrowsiGuard account
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#93000a]/35 border border-red-500/40 text-[#ffdad6] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {checkingSession ? (
            <div className="py-8 text-center text-xs text-[#8d90a0]">
              Verifying secure recovery session...
            </div>
          ) : !hasValidSession ? (
            <div className="text-center space-y-4">
              <div className="p-4 rounded-xl bg-[#93000a]/25 border border-red-500/35 text-xs text-[#ffdad6]">
                Your password reset link is invalid or has expired. Please request a
                fresh recovery email.
              </div>
              <Link
                href="/forgot-password"
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0f69dc] hover:bg-[#2563eb] text-white text-xs font-bold inline-flex items-center justify-center gap-2"
              >
                Request New Reset Link <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : success ? (
            <div className="p-4 rounded-xl bg-[#007d55]/25 border border-[#4edea3]/40 text-center text-xs text-[#4edea3]">
              <CheckCircle2 className="w-8 h-8 mx-auto mb-2" />
              Password updated securely! Redirecting you to sign in...
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#c3c6d7] block mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d90a0]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter new strong password"
                    className="w-full h-11 min-h-[44px] bg-[#0a0e17] border border-[#434655]/45 rounded-xl pl-10 pr-10 text-xs text-white placeholder-[#8d90a0] focus:outline-none focus:border-[#4cd7f6]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8d90a0] hover:text-white transition"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#c3c6d7] block mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d90a0]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full h-11 min-h-[44px] bg-[#0a0e17] border border-[#434655]/45 rounded-xl pl-10 pr-3 text-xs text-white placeholder-[#8d90a0] focus:outline-none focus:border-[#4cd7f6]"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#0a0e17]/80 border border-[#434655]/35 grid grid-cols-2 gap-1.5">
                <PasswordRule met={hasMinLength} text="8+ characters" />
                <PasswordRule met={hasUpper} text="Uppercase letter" />
                <PasswordRule met={hasLower} text="Lowercase letter" />
                <PasswordRule met={hasNumOrSymbol} text="Number or symbol" />
              </div>

              <button
                type="submit"
                disabled={loading || !isStrong || !passwordsMatch}
                className="w-full min-h-[46px] py-2.5 rounded-xl bg-[#0f69dc] hover:bg-[#2563eb] text-white font-headline text-xs sm:text-sm font-bold tracking-wide transition shadow-lg shadow-[#0f69dc]/30 glow-blue disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {loading ? "Updating Password..." : "Update Password"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
