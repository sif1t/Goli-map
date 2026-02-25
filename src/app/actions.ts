"use server";

import { createClient } from "@/lib/supabase-server";
import type { Report, ReportType } from "@/lib/database.types";
import { revalidatePath } from "next/cache";

export async function getReports(): Promise<Report[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(
        "Supabase error fetching reports:",
        error.message,
        error.details,
      );
      console.log(
        "Make sure the reports table exists in your Supabase database",
      );
      return [];
    }

    return data || [];
  } catch (error) {
    console.error("Error in getReports:", error);
    return [];
  }
}

export async function addReport(reportData: {
  title: string;
  description: string;
  type: ReportType;
  latitude: number;
  longitude: number;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const { title, description, type, latitude, longitude } = reportData;

    // Validate inputs
    if (
      !title ||
      !description ||
      !type ||
      latitude === undefined ||
      longitude === undefined
    ) {
      return { success: false, error: "All fields are required" };
    }

    // Create PostGIS POINT format: POINT(longitude latitude)
    const locationPoint = `POINT(${longitude} ${latitude})`;

    const insertData = {
      title,
      description,
      type,
      location: locationPoint,
      latitude,
      longitude,
    };

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reports")
      .insert(insertData as any)
      .select()
      .single();

    if (error) {
      console.error("Error adding report:", error);
      return { success: false, error: error.message };
    }

    // Revalidate the page to show the new report
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Error in addReport:", error);
    return { success: false, error: "Failed to add report" };
  }
}

export async function getNearbyReports(
  latitude: number,
  longitude: number,
  radiusInMeters: number = 5000,
): Promise<Report[]> {
  try {
    const supabase = await createClient();
    // Use PostGIS ST_DWithin to find reports within a certain radius
    // Note: This function must be created in Supabase (see supabase-nearby-function.sql)
    const { data, error } = await supabase.rpc("get_nearby_reports", {
      user_lat: latitude,
      user_lng: longitude,
      radius_meters: radiusInMeters,
    } as any); // Type assertion needed until function is created in Supabase

    if (error) {
      console.error("Error fetching nearby reports:", error);
      // Fallback to getting all reports if the RPC function doesn't exist
      return getReports();
    }

    return data || [];
  } catch (error) {
    console.error("Error in getNearbyReports:", error);
    // Fallback to getting all reports
    return getReports();
  }
}
