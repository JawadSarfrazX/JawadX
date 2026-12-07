import { supabase } from "../../../services/supabase";

export function isMissingTable(error) {
  const msg = (error?.message || "").toLowerCase();
  return error?.code === "42P01" || error?.code === "PGRST205" || msg.includes("schema cache") || msg.includes("does not exist");
}

async function notify(title, message) {
  try {
    await supabase.from("notifications").insert({ title, message, read: false });
  } catch {
    // Notifications table optional hai
  }
}

export async function getAnnouncements() {
  const { data, error } = await supabase
    .from("announcements")
    .select("id, title, message, course_id, created_at, course:courses(code, title)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function addAnnouncement({ course_id, title, message, created_by }) {
  const { error } = await supabase
    .from("announcements")
    .insert({ course_id: course_id || null, title, message, created_by });
  if (error) throw error;
  await notify(`Notice: ${title}`, message);
}

export async function deleteAnnouncement(id) {
  const { error } = await supabase.from("announcements").delete().eq("id", id);
  if (error) throw error;
}

export async function getCampusEvents() {
  const { data, error } = await supabase
    .from("campus_events")
    .select("id, title, description, event_date, location, category, created_at")
    .order("event_date", { ascending: true });
  if (error) {
    if (isMissingTable(error)) return { items: [], missingTable: true };
    throw error;
  }
  return { items: data ?? [], missingTable: false };
}

export async function addCampusEvent({ title, description, event_date, location, category, created_by }) {
  const { error } = await supabase.from("campus_events").insert({
    title,
    description,
    event_date,
    location: location || null,
    category: category || "Campus Event",
    created_by,
  });
  if (error) throw error;
  await notify(`Event: ${title}`, `${event_date}${location ? ` · ${location}` : ""}`);
}

export async function deleteCampusEvent(id) {
  const { error } = await supabase.from("campus_events").delete().eq("id", id);
  if (error) throw error;
}
