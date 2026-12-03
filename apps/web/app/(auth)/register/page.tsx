"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Shield,
  Mail,
  Lock,
  User,
  ArrowRight,
  ArrowLeft,
  Eye,
  Truck,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"driver" | "manager">("driver");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role,
          },
        },
      });

      if (error) {
        if (
          error.message.includes("fetch failed") ||
          !process.env.NEXT_PUBLIC_SUPABASE_URL ||
          process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your_supabase_url")
        ) {
          router.push(role === "driver" ? "/driver" : "/manager");
          return;
        }
        setErrorMsg(error.message);
        return;
      }

      router.push(role === "driver" ? "/driver" : "/manager");
    } catch {
      router.push(role === "driver" ? "/driver" : "/manager");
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
          <div className="text-center mb-6">
            <div className="mx-auto w-12 h-12 rounded-xl bg-[#0f69dc]/20 border border-[#0f69dc]/45 flex items-center justify-center mb-3">
              <Shield className="w-6 h-6 text-[#adc6ff]" />
            </div>
            <h1 className="font-headline text-2xl font-bold text-white">
              Create Account
            </h1>
            <p className="text-xs text-[#8d90a0] mt-1">
              Register your DrowsiGuard ADAS profile
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#93000a]/35 border border-red-500/40 text-[#ffdad6] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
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

            <div>
              <label className="text-xs font-semibold text-[#c3c6d7] block mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d90a0]" />
                <input
                  type="text"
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
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 min-h-[44px] bg-[#0a0e17] border border-[#434655]/45 rounded-xl pl-10 pr-3 text-xs text-white placeholder-[#8d90a0] focus:outline-none focus:border-[#4cd7f6]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] py-2.5 rounded-xl bg-[#0f69dc] hover:bg-[#2563eb] text-white font-headline text-xs font-bold tracking-wide transition shadow-lg shadow-[#0f69dc]/30 glow-blue disabled:opacity-50 flex items-center justify-center gap-1.5 mt-2"
            >
              {loading ? "Creating Account..." : "Register Profile"}
              <ArrowRight className="w-3.5 h-3.5" />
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
