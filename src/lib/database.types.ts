export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      reports: {
        Row: {
          id: string;
          created_at: string;
          title: string;
          description: string;
          type:
            | "narrow_lane"
            | "electrical_hazard"
            | "water_clogging"
            | "verified_shop";
          location: string; // PostGIS geometry stored as text
          latitude: number;
          longitude: number;
          user_id: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          title: string;
          description: string;
          type:
            | "narrow_lane"
            | "electrical_hazard"
            | "water_clogging"
            | "verified_shop";
          location: string;
          latitude: number;
          longitude: number;
          user_id?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          title?: string;
          description?: string;
          type?:
            | "narrow_lane"
            | "electrical_hazard"
            | "water_clogging"
            | "verified_shop";
          location?: string;
          latitude?: number;
          longitude?: number;
          user_id?: string | null;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_nearby_reports: {
        Args: {
          user_lat: number;
          user_lng: number;
          radius_meters: number;
        };
        Returns: Array<{
          id: string;
          created_at: string;
          title: string;
          description: string;
          type:
            | "narrow_lane"
            | "electrical_hazard"
            | "water_clogging"
            | "verified_shop";
          location: string;
          latitude: number;
          longitude: number;
          user_id: string | null;
          distance: number;
        }>;
      };
    };
    Enums: {
      [_ in never]: never;
    };
  };
}

export type Report = Database["public"]["Tables"]["reports"]["Row"];
export type ReportType = Report["type"];
