import { supabase } from "../../../services/supabase";

export async function getCourses() {
  const { data, error } = await supabase
    .from("courses")
    .select("id, code, title, teacher_id, teacher:teachers(id, name), enrollments(count)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((c) => ({
    ...c,
    students: c.enrollments?.[0]?.count ?? 0,
  }));
}

export async function addCourse({ code, title, teacher_id }) {
  const { data, error } = await supabase
    .from("courses")
    .insert({ code, title, teacher_id: teacher_id || null })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateCourse(id, { code, title, teacher_id }) {
  const { error } = await supabase
    .from("courses")
    .update({ code, title, teacher_id: teacher_id || null })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteCourse(id) {
  const { error } = await supabase.from("courses").delete().eq("id", id);
  if (error) throw error;
}

export async function getCourseEnrolledStudentIds(courseId) {
  const { data, error } = await supabase
    .from("enrollments")
    .select("student_id")
    .eq("course_id", courseId);
  if (error) throw error;
  return (data ?? []).map((r) => r.student_id);
}

export async function syncCourseEnrollments(courseId, targetStudentIds) {
  const currentIds = await getCourseEnrolledStudentIds(courseId);
  const currentSet = new Set(currentIds);
  const targetSet = new Set(targetStudentIds);

  const toAdd = targetStudentIds.filter((id) => !currentSet.has(id));
  const toRemove = currentIds.filter((id) => !targetSet.has(id));

  if (toAdd.length) {
    const { error } = await supabase
      .from("enrollments")
      .insert(toAdd.map((student_id) => ({ course_id: courseId, student_id })));
    if (error) throw error;
  }

  if (toRemove.length) {
    const { error } = await supabase
      .from("enrollments")
      .delete()
      .eq("course_id", courseId)
      .in("student_id", toRemove);
    if (error) throw error;
  }
}
