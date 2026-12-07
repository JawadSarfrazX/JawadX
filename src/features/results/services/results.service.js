import { supabase } from "../../../services/supabase";

export async function getCourseAssessments(enrollmentIds) {
  if (!enrollmentIds.length) return [];
  const { data, error } = await supabase
    .from("results")
    .select("title, max_marks")
    .in("enrollment_id", enrollmentIds);
  if (error) throw error;

  const seen = new Map();
  for (const r of data ?? []) {
    if (r.title && !seen.has(r.title)) {
      seen.set(r.title, r.max_marks ?? 100);
    }
  }
  return Array.from(seen.entries()).map(([title, max_marks]) => ({ title, max_marks }));
}

export async function getResults(enrollmentIds, title) {
  if (!enrollmentIds.length || !title) return {};
  const { data, error } = await supabase
    .from("results")
    .select("enrollment_id, marks, max_marks")
    .in("enrollment_id", enrollmentIds)
    .eq("title", title);
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((r) => [r.enrollment_id, String(r.marks)]));
}

// marksMap: { enrollmentId: "45" } (khali values skip hongi)
export async function saveResults(title, maxMarks, marksMap) {
  const rows = Object.entries(marksMap)
    .filter(([, v]) => v !== "" && v != null)
    .map(([enrollment_id, v]) => ({
      enrollment_id,
      title,
      max_marks: Number(maxMarks),
      marks: Number(v),
    }));
  if (!rows.length) return 0;
  const { error } = await supabase
    .from("results")
    .upsert(rows, { onConflict: "enrollment_id,title" });
  if (error) throw error;
  return rows.length;
}
