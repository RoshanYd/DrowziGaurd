import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { EmailOtpType } from "@supabase/supabase-js";
import { UserRole } from "@/types/database";

/**
 * Handles PKCE OAuth & OTP code exchanges for:
 * 1. Google OAuth sign-in / registration (/auth/callback?role=driver|manager)
 * 2. Cross-browser OTP token_hash links (?token_hash=...&type=...)
 * 3. Email confirmation & recovery PKCE links (with graceful cross-browser fallback)
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next");
  const requestedRoleParam = searchParams.get("role");
  const oauthError = searchParams.get("error_description") || searchParams.get("error");

  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(oauthError)}`
    );
  }

  if (!code && !(tokenHash && otpType)) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Missing authentication code. Please try signing in again.")}`
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const cookiesToApply: Array<{
    name: string;
    value: string;
    options: Record<string, unknown>;
  }> = [];

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookiesToApply.push({
            name,
            value,
            options: options as Record<string, unknown>,
          });
        });
      },
    },
  });

  let user = null;
  let errorMessage: string | null = null;

  if (tokenHash && otpType) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    });
    user = data?.user ?? null;
    errorMessage = error?.message ?? null;
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    user = data?.user ?? null;
    errorMessage = error?.message ?? null;
  }

  if (errorMessage || !user) {
    const isPkceVerifierMissing =
      errorMessage?.toLowerCase().includes("code verifier") ||
      errorMessage?.toLowerCase().includes("pkce");

    if (isPkceVerifierMissing) {
      if (nextParam === "/reset-password" || otpType === "recovery") {
        return NextResponse.redirect(
          `${origin}/forgot-password?error=${encodeURIComponent(
            "Reset link was opened in a different browser. Please request a fresh recovery link here."
          )}`
        );
      }
      // Supabase already verified the user's email prior to redirect
      return NextResponse.redirect(`${origin}/login?status=email-verified`);
    }

    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        errorMessage || "Authentication verification failed. Please retry."
      )}`
    );
  }

  let destination = "/driver";

  if (nextParam === "/reset-password" || otpType === "recovery") {
    destination = "/reset-password";
  } else {
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id, full_name, role, created_at")
      .eq("id", user.id)
      .maybeSingle();

    const requestedRole: UserRole =
      requestedRoleParam === "manager" ? "manager" : "driver";

    let finalRole: UserRole =
      existingProfile?.role === "manager" || existingProfile?.role === "driver"
        ? existingProfile.role
        : requestedRole;

    const fullName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split("@")[0] ||
      "DrowsiGuard User";

    if (!existingProfile) {
      await supabase.from("profiles").insert({
        id: user.id,
        full_name: fullName,
        role: requestedRole,
      });
      finalRole = requestedRole;
    } else if (
      requestedRoleParam === "manager" &&
      existingProfile.role !== "manager" &&
      existingProfile.created_at
    ) {
      const ageMs = Date.now() - new Date(existingProfile.created_at).getTime();
      if (ageMs <= 60_000) {
        const { error: updateErr } = await supabase
          .from("profiles")
          .update({ role: "manager" })
          .eq("id", user.id);
        if (!updateErr) {
          finalRole = "manager";
        }
      }
    }

    if (user.user_metadata?.role !== finalRole) {
      await supabase.auth.updateUser({
        data: { role: finalRole, full_name: fullName },
      });
    }

    destination = finalRole === "manager" ? "/manager" : "/driver";
  }

  const response = NextResponse.redirect(`${origin}${destination}`);
  cookiesToApply.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  return response;
}
