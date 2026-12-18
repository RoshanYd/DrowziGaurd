"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedProfile, isSupabaseConfigured } from "@/lib/auth";
import { UserRole } from "@/types/database";

export async function signOutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function getCurrentUserAction(): Promise<{
  authenticated: boolean;
  id?: string;
  email?: string;
  fullName?: string;
  role?: UserRole;
}> {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return { authenticated: false };
  }
  return {
    authenticated: true,
    id: profile.id,
    email: profile.email,
    fullName: profile.fullName,
    role: profile.role,
  };
}
