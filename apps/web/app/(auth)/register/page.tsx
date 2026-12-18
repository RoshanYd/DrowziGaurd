"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Truck,
  AlertCircle,
  CheckCircle2,
  Check,
  X,
} from "lucide-react";
import { createClient, createEmailFlowClient } from "@/lib/supabase/client";
import BrandLogo from "@/components/BrandLogo";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { UserRole } from "@/types/database";

function PasswordRequirement({ met, text }: { met: boolean; text: string }) {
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

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>("driver");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verificationEmailSent, setVerificationEmailSent] = useState(false);

  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const isPasswordStrong = hasMinLength && hasUpper && hasLower && hasNumOrSymbol;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isPasswordStrong) {
      setErrorMsg("Please meet all password strength requirements before continuing.");
      return;
    }

    if (!passwordsMatch) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const emailAuthClient = createEmailFlowClient();
      const { data, error } = await emailAuthClient.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/confirm?role=${role}`,
          data: {
            full_name: fullName.trim(),
            role,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      // If email confirmation is required by Supabase project settings, session will be null
      if (data.user && !data.session) {
        setVerificationEmailSent(true);
        return;
      }

      // Sync immediate session into SSR cookies if email auto-confirm is enabled
      if (data.session) {
        const ssrSupabase = createClient();
        await ssrSupabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
      }

      // Active session granted immediately -> route to dashboard
      router.replace(role === "manager" ? "/manager" : "/driver");
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Account creation failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (verificationEmailSent) {
    return (
      <div className="min-h-screen bg-[#0f131c] text-[#dfe2ef] flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 tactical-grid-bg opacity-35" />
        <div className="w-full max-w-md bg-[#1c1f29]/95 border border-[#434655]/50 rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl relative z-10 text-center">
          <div className="mx-auto w-14 h-14 rounded-full bg-[#007d55]/25 border border-[#4edea3]/45 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-7 h-7 text-[#4edea3]" />
          </div>
          <h1 className="font-headline text-xl font-bold text-white mb-2">
            Verify Your Email Address
          </h1>
          <p className="text-xs text-[#c3c6d7] leading-relaxed mb-5">
            We sent a secure confirmation link to{" "}
            <span className="font-mono text-[#4cd7f6]">{email}</span>. Click the link
            in your inbox to activate your{" "}
            <strong className="text-white">
              {role === "manager" ? "Fleet Manager" : "Driver"}
            </strong>{" "}
            account.
          </p>
          <Link
            href="/login"
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0f69dc] hover:bg-[#2563eb] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition"
          >
            Return to Sign In <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f131c] text-[#dfe2ef] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 tactical-grid-bg opacity-35" />
      <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-80 h-56 bg-[#0f69dc]/18 blur-[110px] rounded-full" />

      <div className="w-full max-w-md relative z-10 flex flex-col gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#c3c6d7] hover:text-white transition self-start px-2 py-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Overview
        </Link>

        <div className="w-full bg-[#1c1f29]/95 border border-[#434655]/50 rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-3">
              <BrandLogo size="lg" />
            </div>
            <h1 className="font-headline text-2xl font-bold text-white">
              Create Account
            </h1>
            <p className="text-xs text-[#8d90a0] mt-1">
              Register as a Driver or Fleet Operations Manager
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#93000a]/35 border border-red-500/40 text-[#ffdad6] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Account Role Selector */}
          <div className="mb-4">
            <label className="text-xs font-semibold text-[#c3c6d7] block mb-1.5">
              Account Role
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole("driver")}
                className={`min-h-[44px] py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  role === "driver"
                    ? "bg-[#0f69dc] border-[#adc6ff]/40 text-white shadow-lg shadow-[#0f69dc]/25"
                    : "bg-[#0a0e17] border-[#434655]/45 text-[#8d90a0] hover:text-white"
                }`}
              >
                <Eye className="w-3.5 h-3.5" /> Driver
              </button>
              <button
                type="button"
                onClick={() => setRole("manager")}
                className={`min-h-[44px] py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  role === "manager"
                    ? "bg-[#0f69dc] border-[#adc6ff]/40 text-white shadow-lg shadow-[#0f69dc]/25"
                    : "bg-[#0a0e17] border-[#434655]/45 text-[#8d90a0] hover:text-white"
                }`}
              >
                <Truck className="w-3.5 h-3.5" /> Fleet Manager
              </button>
            </div>
          </div>

          {/* Continue with Google (Driver & Manager) */}
          <GoogleAuthButton
            role={role}
            label="Sign up with Google"
            onError={(msg) => setErrorMsg(msg)}
          />

          <div className="relative my-5 flex items-center">
            <div className="flex-grow border-t border-[#434655]/40" />
            <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-[#8d90a0]">
              or register with email
            </span>
            <div className="flex-grow border-t border-[#434655]/40" />
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#c3c6d7] block mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d90a0]" />
                <input
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ramesh Sharma"
                  className="w-full h-11 min-h-[44px] bg-[#0a0e17] border border-[#434655]/45 rounded-xl pl-10 pr-3 text-xs text-white placeholder-[#8d90a0] focus:outline-none focus:border-[#4cd7f6]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#c3c6d7] block mb-1.5">
                Email Address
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

            <div>
              <label className="text-xs font-semibold text-[#c3c6d7] block mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d90a0]" />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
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
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d90a0]" />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full h-11 min-h-[44px] bg-[#0a0e17] border border-[#434655]/45 rounded-xl pl-10 pr-3 text-xs text-white placeholder-[#8d90a0] focus:outline-none focus:border-[#4cd7f6]"
                />
              </div>
            </div>

            {/* Live Password Strength Checklist */}
            <div className="p-3 rounded-xl bg-[#0a0e17]/80 border border-[#434655]/35 grid grid-cols-2 gap-1.5">
              <PasswordRequirement met={hasMinLength} text="8+ characters" />
              <PasswordRequirement met={hasUpper} text="Uppercase letter" />
              <PasswordRequirement met={hasLower} text="Lowercase letter" />
              <PasswordRequirement met={hasNumOrSymbol} text="Number or symbol" />
            </div>

            <button
              type="submit"
              disabled={loading || !isPasswordStrong || !passwordsMatch}
              className="w-full min-h-[46px] py-2.5 rounded-xl bg-[#0f69dc] hover:bg-[#2563eb] text-white font-headline text-xs sm:text-sm font-bold tracking-wide transition shadow-lg shadow-[#0f69dc]/30 glow-blue disabled:opacity-50 flex items-center justify-center gap-1.5 mt-2"
            >
              {loading ? "Encrypting & Registering..." : "Create Encrypted Account"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-[#8d90a0]">
            Already registered?{" "}
            <Link
              href="/login"
              className="text-[#4cd7f6] hover:underline font-semibold"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
