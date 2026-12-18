import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { UserRole } from "@/types/database";

/**
 * Handles PKCE code exchanges for:
 * 1. Google OAuth sign-in / registration (/auth/callback?role=driver|manager)
 * 2. Email signup confirmation links
 * 3. Forgot-password recovery links (/auth/callback?next=/reset-password)
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next");
  const requestedRoleParam = searchParams.get("role");
  const oauthError = searchParams.get("error_description") || searchParams.get("error");

  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(oauthError)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Missing authentication code. Please try signing in again.")}`
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  // Track cookies set during code exchange so we can attach them to the final redirect response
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

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        error?.message || "Authentication verification failed. Please retry."
      )}`
    );
  }

  const user = data.user;
  let destination = "/driver";

  // Password recovery redirect
  if (nextParam === "/reset-password") {
    destination = "/reset-password";
  } else {
    // Check authoritative profile row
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
      // Allow initial OAuth role assignment within 60s of signup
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

    // Keep auth metadata in sync cleanly
    if (user.user_metadata?.role !== finalRole) {
      await supabase.auth.updateUser({
        data: { role: finalRole, full_name: fullName },
      });
    }

    if (finalRole === "manager") {
      destination = "/manager";
    } else {
      destination = "/driver";
    }
  }

  const response = NextResponse.redirect(`${origin}${destination}`);
  cookiesToApply.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  return response;
}
