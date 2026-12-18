"use server";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/auth";
import { DriverTelemetryPayload, Shift } from "@/types/database";

export interface ActionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function startShiftAction(vehiclePlate: string): Promise<ActionResult<Shift>> {
  if (!vehiclePlate || vehiclePlate.trim().length === 0) {
    return { success: false, error: "Vehicle plate is required" };
  }

  try {
    if (!isSupabaseConfigured()) {
      return { success: false, error: "Authentication service is not configured." };
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Authentication required. Please sign in first." };
    }

    const { data, error } = await supabase
      .from("shifts")
      .insert({
        driver_id: user.id,
        vehicle_plate: vehiclePlate.toUpperCase().trim(),
        status: "active",
      })
      .select()
      .single();

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, data };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to start shift";
    return { success: false, error: message };
  }
}

export async function stopShiftAction(shiftId: string): Promise<ActionResult<{ shiftId: string }>> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Authentication required." };
    }

    const { error } = await supabase
      .from("shifts")
      .update({
        status: "completed",
        end_time: new Date().toISOString(),
      })
      .eq("id", shiftId)
      .eq("driver_id", user.id);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, data: { shiftId } };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to stop shift";
    return { success: false, error: message };
  }
}

export async function logFatigueEventAction(
  payload: DriverTelemetryPayload
): Promise<ActionResult<{ eventId: string }>> {
  try {
    if (!payload.shift_id || payload.shift_id === "preview-shift") {
      return {
        success: false,
        error: "Start an active shift to persist telemetry events.",
      };
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Authentication required." };
    }

    const { data, error } = await supabase
      .from("fatigue_events")
      .insert({
        shift_id: payload.shift_id,
        driver_id: user.id,
        event_type: payload.event_type,
        perclos_score: payload.perclos_score,
        location_lat: payload.location_lat ?? null,
        location_lng: payload.location_lng ?? null,
      })
      .select("id")
      .single();

    if (error) {
      console.error("Supabase telemetry insert error:", error);
      return { success: false, error: error.message };
    }
    return { success: true, data: { eventId: data.id } };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to log telemetry";
    return { success: false, error: message };
  }
}
