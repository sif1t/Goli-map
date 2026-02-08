import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

// Check if credentials are properly configured
if (
  !supabaseUrl ||
  !supabaseAnonKey ||
  supabaseUrl.includes("your-project-id") ||
  supabaseAnonKey.includes("your-anon-key")
) {
  console.warn(
    "⚠️  Supabase credentials not configured. Please update your .env.local file with valid credentials.",
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
