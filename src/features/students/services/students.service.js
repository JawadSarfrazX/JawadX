import { supabase } from "../../../services/supabase";

const toUi = (s) => ({
  dbId: s.id,
  id: s.student_code,
  name: s.name,
  dept: s.dept,
  semester: s.semester ?? 1,
  status: s.status ?? "Active",
  joined: s.joined || s.created_at,
  profile_id: s.profile_id || null,
});

export async function getStudents() {
  const { data, error } = await supabase
    .from("students")
    .select("id, student_code, name, dept, semester, status, joined, profile_id, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(toUi);
}

export async function addStudent({ name, dept, semester = 1, status = "Active" }) {
  const student_code = `ST-${Date.now().toString().slice(-6)}`;
  const { data, error } = await supabase
    .from("students")
    .insert({
      student_code,
      name,
      dept,
      semester: Number(semester) || 1,
      status: status || "Active",
    })
    .select()
    .single();
  if (error) throw error;
  return toUi(data);
}

export async function updateStudent(dbId, { name, dept, semester, status }) {
  const { data, error } = await supabase
    .from("students")
    .update({
      name,
      dept,
      semester: Number(semester) || 1,
      status,
    })
    .eq("id", dbId)
    .select()
    .single();
  if (error) throw error;
  return toUi(data);
}

export async function deleteStudent(dbId) {
  const { error } = await supabase.from("students").delete().eq("id", dbId);
  if (error) throw error;
}

export async function getStudentCourseIds(studentDbId) {
  const { data, error } = await supabase
    .from("enrollments")
    .select("course_id")
    .eq("student_id", studentDbId);
  if (error) throw error;
  return (data ?? []).map((r) => r.course_id);
}

export async function syncStudentEnrollments(studentDbId, targetCourseIds) {
  const currentIds = await getStudentCourseIds(studentDbId);
  const currentSet = new Set(currentIds);
  const targetSet = new Set(targetCourseIds);

  const toAdd = targetCourseIds.filter((id) => !currentSet.has(id));
  const toRemove = currentIds.filter((id) => !targetSet.has(id));

  if (toAdd.length) {
    const { error } = await supabase
      .from("enrollments")
      .insert(toAdd.map((course_id) => ({ student_id: studentDbId, course_id })));
    if (error) throw error;
  }

  if (toRemove.length) {
    const { error } = await supabase
      .from("enrollments")
      .delete()
      .eq("student_id", studentDbId)
      .in("course_id", toRemove);
    if (error) throw error;
  }
}
