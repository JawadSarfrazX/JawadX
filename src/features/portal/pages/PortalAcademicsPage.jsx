import { Award, CalendarCheck, FileText } from "lucide-react";
import Card from "../../../components/ui/Card";
import { useAuth } from "../../../store/AuthContext";
import usePortalData from "../hooks/usePortalData";

export default function PortalAcademicsPage() {
  const { user } = useAuth();
  const { attendance, results, assignments, loading } = usePortalData(user);

  if (loading) {
    return <Card><p className="py-10 text-center text-stone-500">Loading academics...</p></Card>;
  }

  return (
    <div className="space-y-4">
      {/* Attendance Breakdown */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarCheck size={18} className="text-brand" />
            <h1 className="text-lg font-bold">My Attendance</h1>
          </div>
          <span className="rounded-full bg-brand/15 px-3 py-1 text-xs font-bold text-orange-700 dark:text-orange-300">
            Overall: {attendance.percent != null ? `${attendance.percent}%` : "No records"}
          </span>
        </div>

        {attendance.byCourse.length === 0 ? (
          <p className="py-6 text-center text-sm text-stone-500 dark:text-stone-400">
            You are not enrolled in any courses yet or no attendance has been marked.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {attendance.byCourse.map((c) => (
              <div
                key={c.courseId}
                className="rounded-2xl bg-stone-50 p-4 ring-1 ring-black/5 dark:bg-white/[0.04] dark:ring-white/10"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="rounded-md bg-ink px-2 py-0.5 text-[10px] font-bold text-white">{c.code}</span>
                    <p className="mt-1 font-semibold text-ink dark:text-white">{c.title}</p>
                  </div>
                  <p className="text-xl font-extrabold text-brand">
                    {c.percent != null ? `${c.percent}%` : "—"}
                  </p>
                </div>
                <div className="mt-3 flex gap-3 text-xs text-stone-500 dark:text-stone-400">
                  <span>Present: {c.present}</span>
                  <span>Late: {c.late}</span>
                  <span>Absent: {c.absent}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Assessment Results */}
      <Card>
        <div className="mb-4 flex items-center gap-2">
          <Award size={18} className="text-brand" />
          <h2 className="text-lg font-bold">My Results & Marks</h2>
        </div>

        {results.length === 0 ? (
          <p className="py-6 text-center text-sm text-stone-500 dark:text-stone-400">
            No assessment marks have been uploaded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-left text-xs uppercase tracking-wide text-stone-500 dark:border-white/10 dark:text-stone-400">
                  <th className="pb-2 font-semibold">Course</th>
                  <th className="pb-2 font-semibold">Assessment</th>
                  <th className="pb-2 font-semibold">Marks</th>
                  <th className="pb-2 text-right font-semibold">Percentage</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => {
                  const pct = r.max_marks ? Math.round((Number(r.marks) / Number(r.max_marks)) * 100) : 0;
                  return (
                    <tr key={r.id} className="border-b border-stone-100 last:border-0 dark:border-white/5">
                      <td className="py-3 font-semibold text-ink dark:text-white">
                        {r.course?.code} - {r.course?.title}
                      </td>
                      <td className="py-3 text-stone-600 dark:text-stone-300">{r.title}</td>
                      <td className="py-3 font-semibold">
                        {r.marks} / {r.max_marks}
                      </td>
                      <td className="py-3 text-right">
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          {pct}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Course Assignments */}
      <Card>
        <div className="mb-4 flex items-center gap-2">
          <FileText size={18} className="text-brand" />
          <h2 className="text-lg font-bold">Course Assignments</h2>
        </div>

        {assignments.length === 0 ? (
          <p className="py-6 text-center text-sm text-stone-500 dark:text-stone-400">
            No assignments posted yet.
          </p>
        ) : (
          <div className="space-y-2">
            {assignments.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-stone-50 p-3.5 ring-1 ring-black/5 dark:bg-white/[0.04] dark:ring-white/10"
              >
                <div>
                  <p className="font-semibold text-ink dark:text-white">{a.title}</p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {a.course?.code} - {a.course?.title}
                  </p>
                </div>
                <span className="rounded-lg bg-stone-200/80 px-2.5 py-1 text-xs font-semibold text-stone-700 dark:bg-white/10 dark:text-stone-200">
                  Due: {a.due_date || "Not set"}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
