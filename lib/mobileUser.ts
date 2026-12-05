import { supabaseAdmin } from "@/lib/supabase";
import { normalizePhone } from "@/lib/phone";

export interface MobileUserRecord {
  id: string;
  phone: string;
  created_at?: string;
}

/**
 * Find an existing user by normalized 10-digit mobile number, or create one.
 * Ensures every unique mobile number maps to exactly one unique user ID.
 */
export async function findOrCreateUserByPhone(rawPhone: string): Promise<{
  user: MobileUserRecord | null;
  normalizedPhone: string;
  error?: string;
}> {
  const { valid, normalized } = normalizePhone(rawPhone);
  if (!valid) {
    return {
      user: null,
      normalizedPhone: normalized,
      error: "Please enter a valid 10-digit mobile number.",
    };
  }

  // 1. Lookup existing user by normalized phone
  const { data: existing, error: fetchError } = await supabaseAdmin
    .from("users")
    .select("id, phone, created_at")
    .eq("phone", normalized)
    .maybeSingle();

  if (fetchError) {
    if (fetchError.code === "PGRST205") {
      return {
        user: null,
        normalizedPhone: normalized,
        error: "Database table 'users' does not exist yet. Please run 'scripts/users-schema.sql' in Supabase SQL Editor.",
      };
    }
    if (fetchError.code === "42501") {
      return {
        user: null,
        normalizedPhone: normalized,
        error: "Database permission error on 'users' table. Please run 'scripts/users-schema.sql' in Supabase SQL Editor.",
      };
    }
    return {
      user: null,
      normalizedPhone: normalized,
      error: fetchError.message,
    };
  }

  if (existing) {
    return { user: existing as MobileUserRecord, normalizedPhone: normalized };
  }

  // 2. Insert new mobile-only user record
  const { data: inserted, error: insertError } = await supabaseAdmin
    .from("users")
    .insert([{ phone: normalized }])
    .select("id, phone, created_at")
    .single();

  if (!insertError && inserted) {
    return { user: inserted as MobileUserRecord, normalizedPhone: normalized };
  }

  // Handle race condition if another request inserted the same phone concurrently
  if (insertError?.code === "23505") {
    const { data: retryExisting } = await supabaseAdmin
      .from("users")
      .select("id, phone, created_at")
      .eq("phone", normalized)
      .maybeSingle();

    if (retryExisting) {
      return { user: retryExisting as MobileUserRecord, normalizedPhone: normalized };
    }
  }

  // Fallback if DB still has legacy NOT NULL columns (name/email/password_hash) before running users-schema.sql
  if (insertError?.code === "23502") {
    const { data: legacyInserted, error: legacyError } = await supabaseAdmin
      .from("users")
      .insert([
        {
          phone: normalized,
          name: normalized,
          email: `${normalized}@mobile.fastdelivery.in`,
          password_hash: "mobile-only",
        },
      ])
      .select("id, phone, created_at")
      .single();

    if (!legacyError && legacyInserted) {
      return { user: legacyInserted as MobileUserRecord, normalizedPhone: normalized };
    }
    return {
      user: null,
      normalizedPhone: normalized,
      error: legacyError?.message || "Failed to create mobile user.",
    };
  }

  return {
    user: null,
    normalizedPhone: normalized,
    error: insertError?.message || "Failed to create user record.",
  };
}
