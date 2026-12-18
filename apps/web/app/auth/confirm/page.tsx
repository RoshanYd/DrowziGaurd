"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, RefreshCw, ArrowRight } from "lucide-react";
import { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import BrandLogo from "@/components/BrandLogo";
import { UserRole } from "@/types/database";

function AuthConfirmContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [message, setMessage] = useState("Verifying your secure link across browsers...");

  useEffect(() => {
    let cancelled = false;

    async function resolveSession() {
      const supabase = createClient();
      const nextParam = searchParams.get("next");
      const roleParam = searchParams.get("role");
      const tokenHash = searchParams.get("token_hash");
      const queryType = searchParams.get("type") as EmailOtpType | null;
      const code = searchParams.get("code");
      const queryError =
        searchParams.get("error_description") || searchParams.get("error");

      const hashString =
        typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "";
      const hashParams = new URLSearchParams(hashString);
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      const hashType = hashParams.get("type");
      const hashError =
        hashParams.get("error_description") || hashParams.get("error");

      // Scrub sensitive tokens from browser address bar immediately
      if (typeof window !== "undefined" && window.location.hash) {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search
        );
      }

      if (queryError || hashError) {
        if (!cancelled) {
          setStatus("error");
          setMessage(queryError || hashError || "Verification link is invalid or expired.");
        }
        return;
      }

      try {
        let verifiedType: string | null = hashType || queryType;

        if (accessToken && refreshToken) {
          // Cross-browser implicit link (#access_token=...&refresh_token=...)
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) throw error;
        } else if (tokenHash && queryType) {
          // Cross-browser OTP token_hash link (?token_hash=...&type=...)
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: queryType,
          });
          if (error) throw error;
        } else if (code) {
          // Forward PKCE code to server callback handler
          const qs = searchParams.toString();
          window.location.replace(`/auth/callback${qs ? `?${qs}` : ""}`);
          return;
        } else {
          // Check if session already exists
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (!user) {
            throw new Error("Missing verification token. Please request a fresh link.");
          }
        }

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          throw new Error(userError?.message || "Could not verify user identity.");
        }

        if (verifiedType === "recovery" || nextParam === "/reset-password") {
          if (!cancelled) {
            setStatus("success");
            setMessage("Verified! Opening password reset screen...");
            router.replace("/reset-password");
            router.refresh();
          }
          return;
        }

        // Resolve role cleanly for dashboard redirect
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("role, created_at")
          .eq("id", user.id)
          .maybeSingle();

        const requestedRole: UserRole =
          roleParam === "manager" ? "manager" : "driver";
        let finalRole: UserRole =
          existingProfile?.role === "manager" || existingProfile?.role === "driver"
            ? existingProfile.role
            : user.user_metadata?.role === "manager"
            ? "manager"
            : requestedRole;

        if (!existingProfile) {
          const fullName =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email?.split("@")[0] ||
            "DrowsiGuard User";

          await supabase.from("profiles").insert({
            id: user.id,
            full_name: fullName,
            role: finalRole,
          });
        }

        if (!cancelled) {
          setStatus("success");
          setMessage("Email verified! Opening your dashboard...");
          router.replace(finalRole === "manager" ? "/manager" : "/driver");
          router.refresh();
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setStatus("error");
          setMessage(
            err instanceof Error
              ? err.message
              : "Verification failed. Please sign in or request a new link."
          );
        }
      }
    }

    resolveSession();
    return () => {
      cancelled = true;
    };
  }, [router, searchParams]);

  return (
    <div className="min-h-screen bg-[#0f131c] text-[#dfe2ef] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 tactical-grid-bg opacity-35" />
      <div className="w-full max-w-md bg-[#1c1f29]/95 border border-[#434655]/50 rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl relative z-10 text-center">
        <div className="flex justify-center mb-4">
          <BrandLogo size="lg" />
        </div>

        {status === "verifying" && (
          <div className="space-y-3 py-2">
            <RefreshCw className="w-8 h-8 animate-spin text-[#4cd7f6] mx-auto" />
            <h1 className="font-headline text-xl font-bold text-white">
              Completing Verification
            </h1>
            <p className="text-xs text-[#8d90a0]">{message}</p>
          </div>
        )}

        {status === "success" && (
          <div className="space-y-3 py-2">
            <CheckCircle2 className="w-9 h-9 text-[#4edea3] mx-auto" />
            <h1 className="font-headline text-xl font-bold text-white">
              Verification Successful
            </h1>
            <p className="text-xs text-[#c3c6d7]">{message}</p>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-4 py-2">
            <AlertCircle className="w-9 h-9 text-[#ffb4ab] mx-auto" />
            <h1 className="font-headline text-xl font-bold text-white">
              Link Expired or Already Used
            </h1>
            <p className="text-xs text-[#ffdad6] leading-relaxed">{message}</p>
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Link
                href="/login"
                className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0f69dc] hover:bg-[#2563eb] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                Sign In <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/forgot-password"
                className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-[#262a34] hover:bg-[#31353f] border border-[#434655]/50 text-white text-xs font-semibold inline-flex items-center justify-center"
              >
                Reset Password
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AuthConfirmPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0f131c] flex items-center justify-center text-xs text-[#8d90a0]">
          Verifying authentication link...
        </div>
      }
    >
      <AuthConfirmContent />
    </Suspense>
  );
}
