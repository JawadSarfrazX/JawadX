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

export async function getCmsItems({ publishedOnly = false } = {}) {
  let query = supabase
    .from("cms_items")
    .select("id, title, slug, category, summary, body, published, updated_at, created_at")
    .order("updated_at", { ascending: false });

  if (publishedOnly) {
    query = query.eq("published", true);
  }

  const { data, error } = await query;
  if (error) {
    if (isMissingTable(error)) return { items: [], missingTable: true };
    throw error;
  }
  return { items: data ?? [], missingTable: false };
}

function makeSlug(title) {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || `page-${Date.now()}`
  );
}

export async function addCmsItem({ title, category, summary, body, published, updated_by }) {
  const slug = `${makeSlug(title)}-${Date.now().toString().slice(-4)}`;
  const { error } = await supabase.from("cms_items").insert({
    title,
    slug,
    category,
    summary,
    body,
    published: Boolean(published),
    updated_by,
  });
  if (error) throw error;
}

export async function updateCmsItem(id, { title, category, summary, body, published, updated_by }) {
  const { error } = await supabase
    .from("cms_items")
    .update({
      title,
      category,
      summary,
      body,
      published: Boolean(published),
      updated_by,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw error;
}

export async function toggleCmsPublished(id, published) {
  const { error } = await supabase
    .from("cms_items")
    .update({ published, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteCmsItem(id) {
  const { error } = await supabase.from("cms_items").delete().eq("id", id);
  if (error) throw error;
}
