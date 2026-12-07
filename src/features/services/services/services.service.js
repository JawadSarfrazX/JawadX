import { supabase } from "../../../services/supabase";

function isMissingTable(error) {
  const msg = (error?.message || "").toLowerCase();
  return (
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    msg.includes("schema cache") ||
    msg.includes("does not exist")
  );
}

export async function getMyStudentProfileAndFees(userId) {
  const { data: student, error: sErr } = await supabase
    .from("students")
    .select("id, student_code, name, dept, semester, status")
    .eq("profile_id", userId)
    .maybeSingle();
  if (sErr) throw sErr;
  if (!student) return { student: null, fees: [] };

  const { data: fees, error: fErr } = await supabase
    .from("fees")
    .select("id, category, amount, paid, due_date, created_at")
    .eq("student_id", student.id)
    .order("created_at", { ascending: false });
  if (fErr) throw fErr;

  return { student, fees: fees ?? [] };
}

export async function getServiceRequests(user) {
  let query = supabase
    .from("service_requests")
    .select("id, user_id, student_id, service_type, subject, details, status, admin_note, created_at, student:students(name, student_code, dept)")
    .order("created_at", { ascending: false });

  if (user.role !== "admin") {
    query = query.eq("user_id", user.id);
  }

  const { data, error } = await query;
  if (error) {
    if (isMissingTable(error)) return { items: [], missingTable: true };
    throw error;
  }
  return { items: data ?? [], missingTable: false };
}

export async function createServiceRequest({ user_id, student_id, service_type, subject, details }) {
  const { error } = await supabase.from("service_requests").insert({
    user_id,
    student_id: student_id || null,
    service_type,
    subject,
    details,
    status: "Pending",
  });
  if (error) throw error;
}

export async function updateServiceRequest(id, { status, admin_note }) {
  const { error } = await supabase
    .from("service_requests")
    .update({ status, admin_note: admin_note || null })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteServiceRequest(id) {
  const { error } = await supabase.from("service_requests").delete().eq("id", id);
  if (error) throw error;
}
