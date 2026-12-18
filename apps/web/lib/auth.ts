import { createClient } from "@/lib/supabase/server";
import { UserRole } from "@/types/database";

export interface AuthenticatedProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  accessToken?: string;
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      key &&
      !url.includes("placeholder") &&
      !url.includes("your_supabase_url") &&
      !key.includes("placeholder")
  );
}

/**
 * Resolves the verified authenticated user and their authoritative role from PostgreSQL.
 * Always calls `supabase.auth.getUser()` so JWT authenticity is verified server-side.
 */
export async function getAuthenticatedProfile(): Promise<AuthenticatedProfile | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", user.id)
      .maybeSingle();

    const metaRole =
      user.user_metadata?.role === "manager" ? "manager" : "driver";
    const resolvedRole: UserRole =
      profile?.role === "manager" || profile?.role === "driver"
        ? profile.role
        : metaRole;

    const resolvedName =
      profile?.full_name ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split("@")[0] ||
      "DrowsiGuard User";

    const {
      data: { session },
    } = await supabase.auth.getSession();

    return {
      id: user.id,
      email: user.email || "",
      fullName: resolvedName,
      role: resolvedRole,
      accessToken: session?.access_token,
    };
  } catch {
    return null;
  }
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }
  if (!/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return "Password must include at least one number or special character.";
  }
  return null;
}
