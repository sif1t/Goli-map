"use server";

import { createClient } from "@/lib/supabase-server";
import { revalidatePath } from "next/cache";

export async function signUp(formData: {
  email: string;
  password: string;
  fullName: string;
}): Promise<{ success: boolean; error?: string; message?: string }> {
  try {
    const { email, password, fullName } = formData;

    // Validate inputs
    if (!email || !password || !fullName) {
      return { success: false, error: "All fields are required" };
    }

    if (password.length < 6) {
      return {
        success: false,
        error: "Password must be at least 6 characters long",
      };
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { success: false, error: "Please enter a valid email address" };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      console.error("Signup error:", error);
      return { success: false, error: error.message };
    }

    if (data.user) {
      // Check if email confirmation is required
      const emailConfirmationRequired = !data.session;

      return {
        success: true,
        message: emailConfirmationRequired
          ? "Account created! Please check your email and click the verification link before signing in."
          : "Account created successfully! You can now sign in.",
      };
    }

    return { success: false, error: "An unexpected error occurred" };
  } catch (error) {
    console.error("Error in signUp:", error);
    return { success: false, error: "Failed to create account" };
  }
}

export async function signIn(formData: {
  email: string;
  password: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const { email, password } = formData;

    if (!email || !password) {
      return { success: false, error: "Email and password are required" };
    }

    // Check Supabase connection
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error("Supabase credentials not configured");
      return {
        success: false,
        error:
          "Database connection not configured. Please check your environment variables.",
      };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error("Sign in error:", {
        message: error.message,
        status: (error as any).status,
        code: (error as any).code,
        details: error,
      });

      // Handle specific error cases
      // Database connection error
      if (
        error.message?.includes("Database error") ||
        error.message?.includes("querying schema") ||
        (error as any).status === 500
      ) {
        return {
          success: false,
          error:
            "Database connection error. Please verify your Supabase credentials in .env.local file.",
        };
      }

      // Check error code or message for email not confirmed
      if (
        error.message?.includes("Email not confirmed") ||
        (error as any).code === "email_not_confirmed"
      ) {
        return {
          success: false,
          error:
            "Please verify your email first. Check your inbox for the verification link or contact support.",
        };
      }

      if (error.message === "Invalid login credentials") {
        return {
          success: false,
          error:
            "Invalid email or password. If you just signed up, please verify your email first.",
        };
      }

      return { success: false, error: error.message };
    }

    if (data.session) {
      revalidatePath("/");
      return { success: true };
    }

    return { success: false, error: "Failed to sign in" };
  } catch (error) {
    console.error("Error in signIn:", error);
    return { success: false, error: "Failed to sign in" };
  }
}

export async function signOut(): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Sign out error:", error);
      return { success: false, error: error.message };
    }

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Error in signOut:", error);
    return { success: false, error: "Failed to sign out" };
  }
}

export async function getCurrentUser() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      console.error("Get user error:", error);
      return null;
    }

    return user;
  } catch (error) {
    console.error("Error in getCurrentUser:", error);
    return null;
  }
}
