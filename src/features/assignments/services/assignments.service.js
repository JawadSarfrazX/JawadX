import { supabase } from "../../../services/supabase";

export async function getAssignments() {
  const { data, error } = await supabase
    .from("assignments")
    .select("id, title, due_date, course_id, course:courses(code, title)")
    .order("due_date", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data ?? [];
}

export async function addAssignment({ course_id, title, due_date }) {
  const { error } = await supabase
    .from("assignments")
    .insert({ course_id, title, due_date: due_date || null });
  if (error) throw error;
}

export async function deleteAssignment(id) {
  const { error } = await supabase.from("assignments").delete().eq("id", id);
  if (error) throw error;
}
