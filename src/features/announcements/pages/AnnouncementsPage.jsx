import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { CalendarDays, MapPin, Megaphone, Plus, Search, Trash2 } from "lucide-react";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import Input from "../../../components/ui/Input";
import { useAuth } from "../../../store/AuthContext";
import { getMyCourses } from "../../../services/academic.service";
import {
  getAnnouncements,
  addAnnouncement,
  deleteAnnouncement,
  getCampusEvents,
  addCampusEvent,
  deleteCampusEvent,
} from "../services/announcements.service";

const selectClass =
  "h-11 w-full rounded-xl border border-stone-200 bg-stone-100 px-3.5 text-sm outline-none ring-1 ring-transparent focus:border-brand focus:ring-brand/20 dark:border-white/10 dark:bg-[#1e2330] dark:text-stone-100";

const EMPTY_NOTICE = { course_id: "", title: "", message: "" };
const EMPTY_EVENT = { title: "", description: "", event_date: "", location: "", category: "Academic" };
const EVENT_CATEGORIES = ["Academic", "Workshop", "Sports", "Career Fair", "Seminar", "Other"];

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const canManage = user?.role === "admin" || user?.role === "teacher";
  const isAdmin = user?.role === "admin";

  const [tab, setTab] = useState("notices"); // "notices" | "events"
  const [notices, setNotices] = useState([]);
  const [events, setEvents] = useState([]);
  const [eventsMissing, setEventsMissing] = useState(false);
  const [courses, setCourses] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const [noticeOpen, setNoticeOpen] = useState(false);
  const [eventOpen, setEventOpen] = useState(false);
  const [noticeForm, setNoticeForm] = useState(EMPTY_NOTICE);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [a, ev, c] = await Promise.all([
        getAnnouncements(),
        getCampusEvents(),
        canManage ? getMyCourses(user) : Promise.resolve([]),
      ]);
      setNotices(a);
      setEvents(ev.items);
      setEventsMissing(ev.missingTable);
      setCourses(c);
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

  useEffect(() => {
    if (location.state?.openAdd && canManage) {
      setNoticeForm(EMPTY_NOTICE);
      setError("");
      setTab("notices");
      setNoticeOpen(true);
    }
  }, [location.state, canManage]);

  const filteredNotices = useMemo(
    () =>
      notices.filter((a) =>
        `${a.title} ${a.message} ${a.course?.code ?? ""}`.toLowerCase().includes(query.toLowerCase())
      ),
    [notices, query]
  );

  const filteredEvents = useMemo(
    () =>
      events.filter((ev) =>
        `${ev.title} ${ev.description ?? ""} ${ev.location ?? ""} ${ev.category ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase())
      ),
    [events, query]
  );

  async function submitNotice(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await addAnnouncement({ ...noticeForm, created_by: user.id });
      setNoticeOpen(false);
      setNoticeForm(EMPTY_NOTICE);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitEvent(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await addCampusEvent({ ...eventForm, created_by: user.id });
      setEventOpen(false);
      setEventForm(EMPTY_EVENT);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeNotice(a) {
    if (!window.confirm(`Delete notice "${a.title}"?`)) return;
    try {
      await deleteAnnouncement(a.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeEvent(ev) {
    if (!window.confirm(`Delete event "${ev.title}"?`)) return;
    try {
      await deleteCampusEvent(ev.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl font-bold">Notices & Events</h1>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Campus announcements, course notices, and upcoming events.
          </p>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="flex h-10 items-center gap-2 rounded-full bg-stone-100 px-4 dark:bg-white/[0.06]">
            <Search size={15} className="text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notices or events"
              className="bg-transparent text-sm outline-none dark:text-stone-100"
            />
          </label>

          {canManage && tab === "notices" && (
            <Button onClick={() => { setNoticeForm(EMPTY_NOTICE); setError(""); setNoticeOpen(true); }}>
              <Plus size={16} /> New Notice
            </Button>
          )}
          {isAdmin && tab === "events" && !eventsMissing && (
            <Button variant="brand" onClick={() => { setEventForm(EMPTY_EVENT); setError(""); setEventOpen(true); }}>
              <Plus size={16} /> New Event
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-5 flex gap-2 border-b border-stone-200 pb-3 dark:border-white/10">
        <button
          type="button"
          onClick={() => setTab("notices")}
          className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
            tab === "notices"
              ? "bg-ink text-white dark:bg-white/15"
              : "bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-white/[0.05] dark:text-stone-300"
          }`}
        >
          <Megaphone size={13} /> Notices ({notices.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("events")}
          className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
            tab === "events"
              ? "bg-ink text-white dark:bg-white/15"
              : "bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-white/[0.05] dark:text-stone-300"
          }`}
        >
          <CalendarDays size={13} /> Campus Events ({events.length})
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-600 dark:text-red-400">{error}</p>}

      {loading ? (
        <p className="py-10 text-center text-stone-500">Loading...</p>
      ) : tab === "notices" ? (
        filteredNotices.length === 0 ? (
          <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">
            No notices posted yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {filteredNotices.map((a) => (
              <div
                key={a.id}
                className="flex items-start gap-3 rounded-2xl bg-stone-50 p-4 ring-1 ring-black/5 dark:bg-white/[0.04] dark:ring-white/10"
              >
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand">
                  <Megaphone size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink dark:text-white">{a.title}</p>
                    <span className="rounded-md bg-stone-200/80 px-2 py-0.5 text-[10px] font-bold text-stone-700 dark:bg-white/10 dark:text-stone-300">
                      {a.course?.code ? `Course: ${a.course.code}` : "All Campus"}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-stone-600 dark:text-stone-300">{a.message}</p>
                  <p className="mt-1.5 text-[11px] text-stone-400">
                    Posted {new Date(a.created_at).toLocaleDateString()}
                  </p>
                </div>
                {canManage && (
                  <button
                    onClick={() => removeNotice(a)}
                    aria-label="Delete notice"
                    className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )
      ) : eventsMissing ? (
        <div className="rounded-2xl border border-amber-300/60 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <p className="font-bold">Campus Events table setup required</p>
          <p className="mt-1 text-xs">
            Run <code>supabase_schema.sql</code> in the Supabase SQL Editor to enable the <code>campus_events</code> table.
          </p>
        </div>
      ) : filteredEvents.length === 0 ? (
        <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">
          No upcoming campus events scheduled yet.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredEvents.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 dark:border-white/10 dark:bg-white/[0.04]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-brand/15 px-2.5 py-0.5 text-[11px] font-bold text-orange-700 dark:text-orange-300">
                    {ev.category || "Event"}
                  </span>
                  {isAdmin && (
                    <button
                      onClick={() => removeEvent(ev)}
                      aria-label="Delete event"
                      className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <h3 className="mt-2 font-bold text-ink dark:text-white">{ev.title}</h3>
                {ev.description && (
                  <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                    {ev.description}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-3 border-t border-stone-100 pt-3 text-xs text-stone-500 dark:border-white/10 dark:text-stone-400">
                <span className="flex items-center gap-1">
                  <CalendarDays size={13} className="text-brand" />
                  {ev.event_date ? new Date(ev.event_date).toLocaleDateString() : "TBA"}
                </span>
                {ev.location && (
                  <span className="flex items-center gap-1">
                    <MapPin size={13} className="text-brand" />
                    {ev.location}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Notice Modal */}
      <Modal open={noticeOpen} title="New Notice / Announcement" onClose={() => setNoticeOpen(false)}>
        <form onSubmit={submitNotice} className="space-y-4">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Audience</span>
            <select
              value={noticeForm.course_id}
              onChange={(e) => setNoticeForm({ ...noticeForm, course_id: e.target.value })}
              className={selectClass}
            >
              <option value="">All students & campus</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code} - {c.title}</option>
              ))}
            </select>
          </label>
          <Input
            id="an-title"
            label="Title"
            required
            value={noticeForm.title}
            onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
          />
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Message</span>
            <textarea
              required
              rows={3}
              value={noticeForm.message}
              onChange={(e) => setNoticeForm({ ...noticeForm, message: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-100 p-3 text-sm outline-none ring-1 ring-transparent focus:border-brand focus:ring-brand/20 dark:border-white/10 dark:bg-[#1e2330] dark:text-stone-100"
            />
          </label>
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Posting..." : "Post notice"}
          </Button>
        </form>
      </Modal>

      {/* New Event Modal */}
      <Modal open={eventOpen} title="Schedule Campus Event" onClose={() => setEventOpen(false)}>
        <form onSubmit={submitEvent} className="space-y-4">
          <Input
            id="ev-title"
            label="Event title"
            required
            value={eventForm.title}
            onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              id="ev-date"
              type="date"
              label="Event date"
              required
              value={eventForm.event_date}
              onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })}
            />
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Category</span>
              <select
                value={eventForm.category}
                onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                className={selectClass}
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <Input
            id="ev-loc"
            label="Location / Venue"
            placeholder="Main Auditorium"
            value={eventForm.location}
            onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
          />
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Description</span>
            <textarea
              rows={3}
              value={eventForm.description}
              onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-100 p-3 text-sm outline-none ring-1 ring-transparent focus:border-brand focus:ring-brand/20 dark:border-white/10 dark:bg-[#1e2330] dark:text-stone-100"
            />
          </label>
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <Button type="submit" variant="brand" className="w-full" disabled={busy}>
            {busy ? "Saving..." : "Create event"}
          </Button>
        </form>
      </Modal>
    </Card>
  );
}
