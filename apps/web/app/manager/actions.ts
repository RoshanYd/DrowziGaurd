"use server";

import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedProfile } from "@/lib/auth";
import { FatigueEvent } from "@/types/database";

export interface FleetVehicleDetail {
  shiftId: string;
  driverId: string;
  driverName: string;
  vehiclePlate: string;
  status: "active" | "alert" | "critical";
  lastEvent?: FatigueEvent;
  perclos: number;
  lat: number;
  lng: number;
  speedKmH: number;
  shiftStartTime: string;
}

export async function getActiveFleetAction(): Promise<{
  success: boolean;
  vehicles: FleetVehicleDetail[];
  events: FatigueEvent[];
  error?: string;
}> {
  try {
    const profile = await getAuthenticatedProfile();
    if (!profile) {
      return {
        success: false,
        vehicles: [],
        events: [],
        error: "Authentication required.",
      };
    }

    if (profile.role !== "manager") {
      return {
        success: false,
        vehicles: [],
        events: [],
        error: "Fleet Manager authorization required.",
      };
    }

    const supabase = await createClient();

    // Fetch active shifts with driver profiles
    const { data: shiftsData, error: shiftsError } = await supabase
      .from("shifts")
      .select("*, profiles:driver_id(full_name)")
      .eq("status", "active")
      .order("start_time", { ascending: false });

    if (shiftsError) {
      return {
        success: false,
        vehicles: [],
        events: [],
        error: shiftsError.message,
      };
    }

    // Fetch recent fatigue events (last 24 hours)
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: eventsData, error: eventsError } = await supabase
      .from("fatigue_events")
      .select("*")
      .gte("created_at", yesterday)
      .order("created_at", { ascending: false })
      .limit(50);

    if (eventsError) {
      return {
        success: false,
        vehicles: [],
        events: [],
        error: eventsError.message,
      };
    }

    const vehicles: FleetVehicleDetail[] = (shiftsData || []).map((shift, idx) => {
      const shiftEvents = (eventsData || []).filter((e) => e.shift_id === shift.id);
      const lastEvent = shiftEvents[0];

      const hasMicrosleep = shiftEvents.some((e) => e.event_type === "microsleep");
      const hasYawn = shiftEvents.some((e) => e.event_type === "yawn");

      const status = hasMicrosleep ? "critical" : hasYawn ? "alert" : "active";

      return {
        shiftId: shift.id,
        driverId: shift.driver_id,
        driverName: shift.profiles?.full_name || `Driver ${idx + 1}`,
        vehiclePlate: shift.vehicle_plate,
        status,
        lastEvent,
        perclos: lastEvent ? lastEvent.perclos_score : 0.04,
        lat: lastEvent?.location_lat || 28.6139 + (idx - 1) * 0.03,
        lng: lastEvent?.location_lng || 77.2090 + (idx - 1) * 0.04,
        speedKmH: 58,
        shiftStartTime: shift.start_time,
      };
    });

    return {
      success: true,
      vehicles,
      events: eventsData || [],
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load fleet data";
    return { success: false, vehicles: [], events: [], error: message };
  }
}
