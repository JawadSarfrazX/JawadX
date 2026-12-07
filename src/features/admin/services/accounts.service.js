import { supabase } from "../../../services/supabase";

export async function resetUserPassword(profileId, password) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error("Session expired. Please sign in again.");
  }
  const res = await fetch("/.netlify/functions/admin-reset-password", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ profile_id: profileId, password }),
  });

  const raw = await res.text();
  let json = null;
  try {
    json = raw ? JSON.parse(raw) : null;
  } catch {
    json = null;
  }
  if (!json) {
    throw new Error("Server unreachable. Run 'npx netlify dev' for local development.");
  }
  if (!res.ok) throw new Error(json.error || "Unable to reset password.");
}
