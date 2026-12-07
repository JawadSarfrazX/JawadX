import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && key);
export const supabaseConfigError = isSupabaseConfigured
  ? null
  : "Supabase keys missing hain. Root folder mein .env file banayein aur VITE_SUPABASE_URL aur VITE_SUPABASE_ANON_KEY set karein.";

export const supabase = isSupabaseConfigured ? createClient(url, key) : null;
