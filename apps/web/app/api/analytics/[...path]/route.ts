import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedProfile } from "@/lib/auth";

const ANALYTICS_SERVICE_URL =
  process.env.NEXT_PUBLIC_ANALYTICS_URL || "http://localhost:8000";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const profile = await getAuthenticatedProfile();
    if (!profile || !profile.accessToken) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { path } = await params;
    const subpath = path.join("/");

    // Enforce RBAC for fleet-wide analytics or other drivers' reports
    if (subpath.startsWith("fleet/") && profile.role !== "manager") {
      return NextResponse.json(
        { error: "Fleet Manager role required" },
        { status: 403 }
      );
    }

    if (
      (subpath.startsWith("driver/") || subpath.startsWith("report/")) &&
      profile.role !== "manager"
    ) {
      const requestedDriverId = path[1];
      if (requestedDriverId && requestedDriverId !== profile.id) {
        return NextResponse.json(
          { error: "Unauthorized access to driver telemetry" },
          { status: 403 }
        );
      }
    }

    const searchParams = request.nextUrl.searchParams.toString();
    const query = searchParams ? `?${searchParams}` : "";
    const targetUrl = `${ANALYTICS_SERVICE_URL}/api/analytics/${subpath}${query}`;

    const res = await fetch(targetUrl, {
      method: "GET",
      headers: {
        Accept: request.headers.get("accept") || "*/*",
        Authorization: `Bearer ${profile.accessToken}`,
      },
      cache: "no-store",
    });

    const contentType = res.headers.get("content-type") || "";

    if (contentType.includes("application/pdf")) {
      const buffer = await res.arrayBuffer();
      return new NextResponse(buffer, {
        status: res.status,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition":
            res.headers.get("content-disposition") ||
            'attachment; filename="report.pdf"',
        },
      });
    }

    const data = await res.json().catch(() => null);
    return NextResponse.json(data, { status: res.status });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Analytics proxy error";
    return NextResponse.json(
      { error: "Failed to connect to analytics microservice", detail: message },
      { status: 502 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const profile = await getAuthenticatedProfile();
    if (!profile || !profile.accessToken) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { path } = await params;
    const subpath = path.join("/");
    const body = await request.json().catch(() => ({}));

    const targetUrl = `${ANALYTICS_SERVICE_URL}/api/analytics/${subpath}`;

    const res = await fetch(targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${profile.accessToken}`,
      },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => null);
    return NextResponse.json(data, { status: res.status });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Analytics proxy error";
    return NextResponse.json(
      { error: "Failed to connect to analytics microservice", detail: message },
      { status: 502 }
    );
  }
}
