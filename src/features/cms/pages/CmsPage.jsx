import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { BookOpen, Eye, FileText, Globe, Lock, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import Input from "../../../components/ui/Input";
import { useAuth } from "../../../store/AuthContext";
import {
  getCmsItems,
  addCmsItem,
  updateCmsItem,
  toggleCmsPublished,
  deleteCmsItem,
} from "../services/cms.service";

const CATEGORIES = [
  "Academic Policy",
  "Campus Guide",
  "Admission Info",
  "IT & Portal Help",
  "Rules & Regulations",
];

const EMPTY = {
  title: "",
  category: "Campus Guide",
  summary: "",
  body: "",
  published: true,
};

const selectClass =
  "h-11 w-full rounded-xl border border-stone-200 bg-stone-100 px-3.5 text-sm outline-none ring-1 ring-transparent focus:border-brand focus:ring-brand/20 dark:border-white/10 dark:bg-[#1e2330] dark:text-stone-100";

export default function CmsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const isAdmin = user?.role === "admin";

  const [rows, setRows] = useState([]);
  const [missingTable, setMissingTable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [modal, setModal] = useState(null); // null | "new" | item id
  const [form, setForm] = useState(EMPTY);
  const [previewItem, setPreviewItem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await getCmsItems({ publishedOnly: !isAdmin });
      setRows(res.items);
      setMissingTable(res.missingTable);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  useEffect(() => {
    if (location.state?.openAdd && isAdmin) {
      openNew();
    }
  }, [location.state, isAdmin]);

  const filtered = useMemo(
    () =>
      rows.filter((item) => {
        if (categoryFilter !== "All" && item.category !== categoryFilter) return false;
        return `${item.title} ${item.summary ?? ""} ${item.category ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase());
      }),
    [rows, query, categoryFilter]
  );

  function openNew() {
    setForm(EMPTY);
    setError("");
    setModal("new");
  }

  function openEdit(item) {
    setForm({
      title: item.title,
      category: item.category || "Campus Guide",
      summary: item.summary || "",
      body: item.body || "",
      published: Boolean(item.published),
    });
    setError("");
    setModal(item.id);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (modal === "new") await addCmsItem({ ...form, updated_by: user.id });
      else await updateCmsItem(modal, { ...form, updated_by: user.id });
      setModal(null);
      setForm(EMPTY);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function togglePublish(item) {
    try {
      await toggleCmsPublished(item.id, !item.published);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await deleteCmsItem(item.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const publishedCount = rows.filter((r) => r.published).length;

  return (
    <div className="space-y-4">
      {isAdmin && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Card>
            <p className="text-xs text-stone-500 dark:text-stone-400">Total CMS Pages</p>
            <p className="mt-1 text-2xl font-extrabold text-ink dark:text-white">{rows.length}</p>
          </Card>
          <Card>
            <p className="text-xs text-stone-500 dark:text-stone-400">Published Live</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">{publishedCount}</p>
          </Card>
          <Card>
            <p className="text-xs text-stone-500 dark:text-stone-400">Drafts</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-600 dark:text-amber-400">
              {rows.length - publishedCount}
            </p>
          </Card>
        </div>
      )}

      <Card>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div>
            <h1 className="text-xl font-bold">
              {isAdmin ? "Content Management System (CMS)" : "Campus Knowledge Base & Guides"}
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {isAdmin
                ? "Publish and manage campus policies, handbooks, guides, and portal resources."
                : "University policies, academic guides, and important campus documents."}
            </p>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-full border border-stone-200 bg-stone-100 px-3 text-xs font-semibold outline-none dark:border-white/10 dark:bg-white/[0.06] dark:text-stone-200"
            >
              <option value="All">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <label className="flex h-10 items-center gap-2 rounded-full bg-stone-100 px-4 dark:bg-white/[0.06]">
              <Search size={15} className="text-stone-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search CMS content"
                className="bg-transparent text-sm outline-none dark:text-stone-100"
              />
            </label>

            {isAdmin && !missingTable && (
              <Button onClick={openNew}>
                <Plus size={16} /> New Page
              </Button>
            )}
          </div>
        </div>

        {error && <p className="mb-4 text-sm text-red-600 dark:text-red-400">{error}</p>}

        {loading ? (
          <p className="py-10 text-center text-stone-500">Loading CMS content...</p>
        ) : missingTable ? (
          <div className="rounded-2xl border border-amber-300/60 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <p className="font-bold">CMS table setup required</p>
            <p className="mt-1 text-xs">
              Run <code>supabase_schema.sql</code> in the Supabase SQL Editor to enable the <code>cms_items</code> table.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">
            {rows.length === 0
              ? isAdmin
                ? "No CMS pages yet. Click New Page to create one."
                : "No published guides available yet."
              : "No matching articles found."}
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-stone-50/70 p-4 transition hover:border-brand/40 dark:border-white/10 dark:bg-white/[0.04]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand/15 px-2.5 py-0.5 text-[11px] font-bold text-orange-700 dark:text-orange-300">
                      <BookOpen size={11} /> {item.category}
                    </span>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => togglePublish(item)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          item.published
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : "bg-stone-200 text-stone-600 dark:bg-white/10 dark:text-stone-300"
                        }`}
                      >
                        {item.published ? <Globe size={11} /> : <Lock size={11} />}
                        {item.published ? "Published" : "Draft"}
                      </button>
                    )}
                  </div>

                  <h3 className="mt-2.5 font-bold text-ink dark:text-white">{item.title}</h3>
                  {item.summary && (
                    <p className="mt-1 line-clamp-2 text-xs text-stone-600 dark:text-stone-300">
                      {item.summary}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-stone-200/70 pt-3 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline"
                  >
                    <Eye size={14} /> Read article
                  </button>

                  {isAdmin && (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        aria-label="Edit CMS page"
                        className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/70 dark:hover:bg-white/10"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(item)}
                        aria-label="Delete CMS page"
                        className="rounded-lg p-1.5 text-stone-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Create / Edit CMS Modal */}
      <Modal
        open={modal !== null}
        title={modal === "new" ? "Create CMS Page" : "Edit CMS Page"}
        maxWidth="max-w-xl"
        onClose={() => setModal(null)}
      >
        <form onSubmit={submit} className="space-y-4">
          <Input
            id="cms-title"
            label="Title"
            required
            placeholder="e.g. Exam Attendance Policy 2026"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Category</span>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={selectClass}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>

            <label className="flex items-end gap-2.5 pb-2.5 text-sm font-medium text-stone-700 dark:text-stone-200">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="size-4 accent-brand"
              />
              Publish to Student & Teacher Portal
            </label>
          </div>

          <Input
            id="cms-summary"
            label="Short Summary"
            placeholder="1-2 line overview for cards & search"
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
          />

          <label className="block text-sm">
            <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Content Body</span>
            <textarea
              required
              rows={6}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="Write detailed policy, guide, or instructions..."
              className="w-full rounded-xl border border-stone-200 bg-stone-100 p-3 text-sm outline-none ring-1 ring-transparent focus:border-brand focus:ring-brand/20 dark:border-white/10 dark:bg-[#1e2330] dark:text-stone-100"
            />
          </label>

          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

          <Button type="submit" variant="brand" className="w-full" disabled={busy}>
            {busy ? "Saving..." : "Save CMS Page"}
          </Button>
        </form>
      </Modal>

      {/* Reader Modal */}
      <Modal
        open={previewItem !== null}
        title={previewItem?.title || ""}
        maxWidth="max-w-xl"
        onClose={() => setPreviewItem(null)}
      >
        {previewItem && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand/15 px-2.5 py-0.5 font-bold text-orange-700 dark:text-orange-300">
                <FileText size={12} /> {previewItem.category}
              </span>
              <span className="text-stone-400">
                Updated {new Date(previewItem.updated_at || previewItem.created_at).toLocaleDateString()}
              </span>
            </div>
            {previewItem.summary && (
              <p className="rounded-xl bg-stone-100 p-3 text-xs font-medium text-stone-700 dark:bg-white/[0.06] dark:text-stone-300">
                {previewItem.summary}
              </p>
            )}
            <div className="whitespace-pre-wrap text-sm leading-relaxed text-stone-700 dark:text-stone-200">
              {previewItem.body}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
