"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Truck,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import BrandLogo from "@/components/BrandLogo";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { UserRole } from "@/types/database";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>("driver");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const err = searchParams.get("error");
    const status = searchParams.get("status");
    const redirectTarget = searchParams.get("redirect");

    if (err) setErrorMsg(err);
    if (status === "password-updated") {
      setStatusMsg("Your password has been updated securely. Please sign in.");
    } else if (status === "email-verified") {
      setStatusMsg("Your email is verified! Please sign in below to continue.");
    }
    if (redirectTarget?.startsWith("/manager")) {
      setRole("manager");
    }
  }, [searchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      if (data.user) {
        // Always route according to verified PostgreSQL profile role
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", data.user.id)
          .maybeSingle();

        const verifiedRole: UserRole =
          profile?.role === "manager" || profile?.role === "driver"
            ? profile.role
            : data.user.user_metadata?.role === "manager"
            ? "manager"
            : "driver";

        const redirectParam = searchParams.get("redirect");
        if (redirectParam && redirectParam.startsWith("/")) {
          if (redirectParam.startsWith("/manager") && verifiedRole !== "manager") {
            router.replace("/driver");
          } else {
            router.replace(redirectParam);
          }
        } else {
          router.replace(verifiedRole === "manager" ? "/manager" : "/driver");
        }
        router.refresh();
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Authentication failed. Please try again."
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
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#c3c6d7] hover:text-white transition self-start px-2 py-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Overview
        </Link>

        <div className="w-full bg-[#1c1f29]/95 border border-[#434655]/50 rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
          {/* Brand */}
          <div className="text-center mb-6">
            <div className="flex justify-center mb-3">
              <BrandLogo size="lg" />
            </div>
            <h1 className="font-headline text-2xl font-bold text-white">
              Sign In to DrowsiGuard
            </h1>
            <p className="text-xs text-[#8d90a0] mt-1">
              Encrypted access for Drivers &amp; Fleet Operations Managers
            </p>
          </div>

          {statusMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#007d55]/25 border border-[#4edea3]/40 text-[#4edea3] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#93000a]/35 border border-red-500/40 text-[#ffdad6] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Portal Role Selector */}
          <div className="mb-4">
            <label className="text-xs font-semibold text-[#c3c6d7] block mb-1.5">
              Portal Access Role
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
                <Eye className="w-3.5 h-3.5" /> Driver Cabin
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
            label="Continue with Google"
            onError={(msg) => setErrorMsg(msg)}
          />

          <div className="relative my-5 flex items-center">
            <div className="flex-grow border-t border-[#434655]/40" />
            <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-[#8d90a0]">
              or sign in with email
            </span>
            <div className="flex-grow border-t border-[#434655]/40" />
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {/* Email */}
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

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#c3c6d7]">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] text-[#4cd7f6] hover:underline font-medium"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d90a0]" />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] py-2.5 rounded-xl bg-[#0f69dc] hover:bg-[#2563eb] text-white font-headline text-xs sm:text-sm font-bold tracking-wide transition shadow-lg shadow-[#0f69dc]/30 glow-blue disabled:opacity-50 flex items-center justify-center gap-1.5 mt-2"
            >
              {loading ? "Verifying Credentials..." : "Sign In to Portal"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Security Note */}
          <div className="mt-5 pt-4 border-t border-[#434655]/35 flex items-center justify-center gap-1.5 text-[11px] text-[#8d90a0]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#4edea3] shrink-0" />
            <span>Bcrypt Password Hashing • PKCE OAuth • Row-Level Security</span>
          </div>

          <div className="mt-4 text-center text-xs text-[#8d90a0]">
            Need an account?{" "}
            <Link
              href="/register"
              className="text-[#4cd7f6] hover:underline font-semibold"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0f131c] flex items-center justify-center text-xs text-[#8d90a0]">
          Loading authentication portal...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
