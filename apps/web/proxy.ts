import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

const PROTECTED_PREFIXES = ["/driver", "/manager", "/api/analytics"];
const AUTH_PAGES = ["/login", "/register", "/forgot-password"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (
    !supabaseUrl ||
    !supabaseKey ||
    supabaseUrl.includes("placeholder") ||
    supabaseUrl.includes("your_supabase_url")
  ) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Always verify session authenticity with Supabase Auth server
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isAuthPage = AUTH_PAGES.some((page) => pathname.startsWith(page));

  // Unauthenticated access checks
  if (!user && isProtected) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Resolve verified database role when authenticated
  if (user && (isProtected || isAuthPage)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    const role =
      profile?.role === "manager" || profile?.role === "driver"
        ? profile.role
        : user.user_metadata?.role === "manager"
        ? "manager"
        : "driver";

    // Redirect signed-in users away from auth pages directly to their portal
    if (isAuthPage) {
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = role === "manager" ? "/manager" : "/driver";
      targetUrl.search = "";
      return NextResponse.redirect(targetUrl);
    }

    // Strict RBAC: Drivers cannot access Fleet Manager operations
    if (pathname.startsWith("/manager") && role !== "manager") {
      const driverUrl = request.nextUrl.clone();
      driverUrl.pathname = "/driver";
      driverUrl.searchParams.set("notice", "manager-access-required");
      return NextResponse.redirect(driverUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/driver/:path*",
    "/manager/:path*",
    "/api/analytics/:path*",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ],
};
