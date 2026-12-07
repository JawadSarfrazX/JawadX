import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, FileCheck, HelpCircle, Plus, Search, Trash2, Wallet } from "lucide-react";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import Input from "../../../components/ui/Input";
import { useAuth } from "../../../store/AuthContext";
import {
  getMyStudentProfileAndFees,
  getServiceRequests,
  createServiceRequest,
  updateServiceRequest,
  deleteServiceRequest,
} from "../services/services.service";

const SERVICE_TYPES = [
  "Transcript Request",
  "Bonafide Certificate",
  "Student ID Card",
  "Fee Verification",
  "Leave / Semester Freeze",
  "Course Add / Drop",
  "Other Support",
];

const STATUSES = ["Pending", "In Progress", "Approved", "Rejected"];

const STATUS_STYLE = {
  Pending: "bg-amber-400/15 text-amber-700 dark:text-amber-300",
  "In Progress": "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  Approved: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  Rejected: "bg-red-500/15 text-red-700 dark:text-red-400",
};

const selectClass =
  "h-11 w-full rounded-xl border border-stone-200 bg-stone-100 px-3.5 text-sm outline-none ring-1 ring-transparent focus:border-brand focus:ring-brand/20 dark:border-white/10 dark:bg-[#1e2330] dark:text-stone-100";

export default function StudentServicesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [student, setStudent] = useState(null);
  const [fees, setFees] = useState([]);
  const [requests, setRequests] = useState([]);
  const [missingTable, setMissingTable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // New Request Modal (Student/Teacher)
  const [openNew, setOpenNew] = useState(false);
  const [form, setForm] = useState({ service_type: SERVICE_TYPES[0], subject: "", details: "" });
  const [busy, setBusy] = useState(false);

  // Admin Review Modal
  const [reviewItem, setReviewItem] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: "Pending", admin_note: "" });

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [reqRes, stRes] = await Promise.all([
        getServiceRequests(user),
        user.role === "student" ? getMyStudentProfileAndFees(user.id) : Promise.resolve({ student: null, fees: [] }),
      ]);
      setRequests(reqRes.items);
      setMissingTable(reqRes.missingTable);
      setStudent(stRes.student);
      setFees(stRes.fees);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.role]);

  const filteredRequests = useMemo(
    () =>
      requests.filter((r) => {
        if (statusFilter !== "All" && r.status !== statusFilter) return false;
        return `${r.service_type} ${r.subject} ${r.student?.name ?? ""} ${r.student?.student_code ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase());
      }),
    [requests, query, statusFilter]
  );

  async function submitNew(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await createServiceRequest({
        user_id: user.id,
        student_id: student?.id || null,
        ...form,
      });
      setOpenNew(false);
      setForm({ service_type: SERVICE_TYPES[0], subject: "", details: "" });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function openReview(r) {
    setReviewItem(r);
    setReviewForm({ status: r.status, admin_note: r.admin_note || "" });
  }

  async function submitReview(e) {
    e.preventDefault();
    if (!reviewItem) return;
    setBusy(true);
    setError("");
    try {
      await updateServiceRequest(reviewItem.id, reviewForm);
      setReviewItem(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(r) {
    if (!window.confirm(`Delete request "${r.subject}"?`)) return;
    try {
      await deleteServiceRequest(r.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const paidFees = fees.filter((f) => f.paid).reduce((s, f) => s + Number(f.amount), 0);
  const pendingFees = fees.filter((f) => !f.paid).reduce((s, f) => s + Number(f.amount), 0);

  return (
    <div className="space-y-4">
      {/* Student Fees Overview */}
      {user.role === "student" && (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wallet size={18} className="text-brand" />
              <h2 className="text-lg font-bold">My Fee Challans & Status</h2>
            </div>
            <div className="flex gap-2 text-xs font-bold">
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-700 dark:text-emerald-400">
                Paid: Rs {paidFees.toLocaleString()}
              </span>
              <span className="rounded-full bg-amber-400/15 px-3 py-1 text-amber-700 dark:text-amber-300">
                Pending: Rs {pendingFees.toLocaleString()}
              </span>
            </div>
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-stone-500">Loading fee records...</p>
          ) : fees.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone-500 dark:text-stone-400">
              No fee challans have been generated for your account yet.
            </p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {fees.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-2xl bg-stone-50 p-3.5 ring-1 ring-black/5 dark:bg-white/[0.04] dark:ring-white/10"
                >
                  <div>
                    <p className="text-sm font-bold text-ink dark:text-white">{f.category}</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Due: {f.due_date || "Not set"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-ink dark:text-white">
                      Rs {Number(f.amount).toLocaleString()}
                    </p>
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        f.paid
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                          : "bg-amber-400/15 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {f.paid ? "Paid" : "Pending"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Admin Summary Stats */}
      {isAdmin && (
        <div className="grid gap-3 sm:grid-cols-4">
          <Card>
            <p className="text-xs text-stone-500 dark:text-stone-400">Total Requests</p>
            <p className="mt-1 text-2xl font-extrabold">{requests.length}</p>
          </Card>
          <Card>
            <p className="text-xs text-stone-500 dark:text-stone-400">Pending</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-600 dark:text-amber-400">
              {requests.filter((r) => r.status === "Pending").length}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-stone-500 dark:text-stone-400">In Progress</p>
            <p className="mt-1 text-2xl font-extrabold text-sky-600 dark:text-sky-400">
              {requests.filter((r) => r.status === "In Progress").length}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-stone-500 dark:text-stone-400">Approved</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {requests.filter((r) => r.status === "Approved").length}
            </p>
          </Card>
        </div>
      )}

      {/* Service Requests / Helpdesk */}
      <Card>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div>
            <h1 className="text-xl font-bold">
              {isAdmin ? "Student Services Desk" : "Student Services & Requests"}
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {isAdmin
                ? "Manage transcripts, bonafide certificates, ID cards, and student support requests."
                : "Submit and track requests for transcripts, bonafide certificates, ID cards, or support."}
            </p>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-full border border-stone-200 bg-stone-100 px-3 text-xs font-semibold outline-none dark:border-white/10 dark:bg-white/[0.06] dark:text-stone-200"
            >
              <option value="All">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <label className="flex h-10 items-center gap-2 rounded-full bg-stone-100 px-4 dark:bg-white/[0.06]">
              <Search size={15} className="text-stone-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search requests"
                className="bg-transparent text-sm outline-none dark:text-stone-100"
              />
            </label>

            {!isAdmin && !missingTable && (
              <Button variant="brand" onClick={() => setOpenNew(true)}>
                <Plus size={16} /> New Request
              </Button>
            )}
          </div>
        </div>

        {/* Quick Service Shortcut Pills for Students */}
        {!isAdmin && !missingTable && (
          <div className="mb-4 flex flex-wrap gap-2">
            {SERVICE_TYPES.slice(0, 5).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setForm({ service_type: type, subject: `${type}`, details: "" });
                  setOpenNew(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-brand/15 hover:text-brand dark:bg-white/[0.06] dark:text-stone-200"
              >
                <HelpCircle size={12} /> {type}
              </button>
            ))}
          </div>
        )}

        {error && <p className="mb-4 text-sm text-red-600 dark:text-red-400">{error}</p>}

        {loading ? (
          <p className="py-10 text-center text-stone-500">Loading requests...</p>
        ) : missingTable ? (
          <div className="rounded-2xl border border-amber-300/60 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <p className="font-bold">Student Services table setup required</p>
            <p className="mt-1 text-xs">
              Run <code>supabase_schema.sql</code> in the Supabase SQL Editor to enable the <code>service_requests</code> table.
            </p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">
            No service requests found.
          </p>
        ) : (
          <div className="space-y-2.5">
            {filteredRequests.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-start gap-3 rounded-2xl bg-stone-50 p-4 ring-1 ring-black/5 dark:bg-white/[0.04] dark:ring-white/10"
              >
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand">
                  {r.status === "Approved" ? <CheckCircle2 size={16} /> : <Clock size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-ink dark:text-white">{r.subject}</p>
                    <span className="rounded-md bg-stone-200/80 px-2 py-0.5 text-[10px] font-bold text-stone-700 dark:bg-white/10 dark:text-stone-300">
                      {r.service_type}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLE[r.status] || STATUS_STYLE.Pending}`}>
                      {r.status}
                    </span>
                  </div>
                  {isAdmin && r.student && (
                    <p className="mt-0.5 text-xs font-semibold text-stone-500 dark:text-stone-400">
                      Student: {r.student.name} ({r.student.student_code}) · {r.student.dept}
                    </p>
                  )}
                  {r.details && (
                    <p className="mt-1 text-xs text-stone-600 dark:text-stone-300">{r.details}</p>
                  )}
                  {r.admin_note && (
                    <p className="mt-2 rounded-xl bg-white px-3 py-2 text-xs text-stone-700 ring-1 ring-black/5 dark:bg-white/[0.05] dark:text-stone-200 dark:ring-white/10">
                      <span className="font-bold text-brand">Admin Note:</span> {r.admin_note}
                    </p>
                  )}
                  <p className="mt-1.5 text-[11px] text-stone-400">
                    Submitted {new Date(r.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openReview(r)}
                      className="inline-flex items-center gap-1 rounded-xl bg-ink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-black dark:bg-white/15"
                    >
                      <FileCheck size={13} /> Update
                    </button>
                  )}
                  {(isAdmin || r.status === "Pending") && (
                    <button
                      type="button"
                      onClick={() => remove(r)}
                      aria-label="Delete request"
                      className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* New Request Modal */}
      <Modal open={openNew} title="New Service Request" onClose={() => setOpenNew(false)}>
        <form onSubmit={submitNew} className="space-y-4">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Service Type</span>
            <select
              value={form.service_type}
              onChange={(e) => setForm({ ...form, service_type: e.target.value })}
              className={selectClass}
            >
              {SERVICE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>
          <Input
            id="srv-subject"
            label="Subject"
            required
            placeholder="e.g. Official Transcript for Internship"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          />
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Details</span>
            <textarea
              required
              rows={3}
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              placeholder="Provide any required details..."
              className="w-full rounded-xl border border-stone-200 bg-stone-100 p-3 text-sm outline-none ring-1 ring-transparent focus:border-brand focus:ring-brand/20 dark:border-white/10 dark:bg-[#1e2330] dark:text-stone-100"
            />
          </label>
          <Button type="submit" variant="brand" className="w-full" disabled={busy}>
            {busy ? "Submitting..." : "Submit Request"}
          </Button>
        </form>
      </Modal>

      {/* Admin Review Modal */}
      <Modal open={reviewItem !== null} title="Update Service Request" onClose={() => setReviewItem(null)}>
        <form onSubmit={submitReview} className="space-y-4">
          <p className="text-sm font-semibold text-ink dark:text-white">{reviewItem?.subject}</p>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Status</span>
            <select
              value={reviewForm.status}
              onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })}
              className={selectClass}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Admin Note (visible to student)</span>
            <textarea
              rows={3}
              value={reviewForm.admin_note}
              onChange={(e) => setReviewForm({ ...reviewForm, admin_note: e.target.value })}
              placeholder="e.g. Collect your signed transcript from Admin Block Room 102."
              className="w-full rounded-xl border border-stone-200 bg-stone-100 p-3 text-sm outline-none ring-1 ring-transparent focus:border-brand focus:ring-brand/20 dark:border-white/10 dark:bg-[#1e2330] dark:text-stone-100"
            />
          </label>
          <Button type="submit" variant="brand" className="w-full" disabled={busy}>
            {busy ? "Updating..." : "Save Status"}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
