"use server";

import { supabase } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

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
      return {
        success: true,
        message: "Account created successfully! Please check your email to verify your account.",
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

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error("Sign in error:", error);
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
    const { data: { user }, error } = await supabase.auth.getUser();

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
