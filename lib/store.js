import { cache } from "react";
import { db } from "./supabase";
import { isBlank, dropUnrangedTwins, askBorrowedRanges, tidyRow } from "./merge";
import { testIdentity } from "./results";
import { normaliseUnit, farFromPast, SIZE_REASON } from "./units";

// Reports live in Supabase: table "reports" (one row per report: the merged
// reading as JSON, and its page pictures' paths in the private "pages"
// bucket). Row Level Security returns only the logged-in person's rows.

// All of the person's reports, fetched once per page view
const rows = cache(async () => {
  const { data, error } = await (await db()).from("reports").select("id, data, pages");
  if (error) throw new Error(error.message);
  return data;
});

// Every report's results as the screens show them, once per page view
const tidied = cache(async () => {
  const all = new Map();
  for (const x of await rows()) {
    all.set(x.id, askBorrowedRanges(dropUnrangedTwins((x.data.results || []).filter((y) => !isBlank(y)).map(tidyRow))));
  }
  return all;
});

export async function saveReport(merged, pagePaths) {
  const supabase = await db();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims?.sub;
  // Pages must be the person's own uploads (storage rules check this too)
  if (!uid || !pagePaths.every((p) => typeof p === "string" && p.startsWith(`${uid}/`))) {
    throw new Error("Those pages don't belong to this account.");
  }
  const id = String(Date.now());
  const { error } = await supabase.from("reports").insert({ id, data: merged, pages: pagePaths });
  if (error) throw new Error(error.message);
  return id;
}

export async function loadReport(id) {
  const row = (await rows()).find((x) => x.id === String(id));
  if (!row) throw new Error("Report not found");
  const r = structuredClone(row.data);
  // Reports saved before mergePages learned this: a lab page with results and
  // no lines of its own is part of this report, not another report
  r.others = (r.others || []).filter(
    (o) => o.key_lines?.length || !(r.results || []).some((x) => x.page === o.page)
  );
  // Saved before mergePages dropped blank lines (tests printed but not done)
  const all = await tidied();
  r.results = structuredClone(all.get(row.id));
  // The size check ran against the results saved before this report, some
  // since corrected or re-read: ask again only if it still looks far off
  const key = (x) => `${testIdentity(x).key}|${normaliseUnit(x)}`;
  for (const x of r.results) {
    if (x.check_reason !== SIZE_REASON || x.verified_by_person) continue;
    const prev = [...all].filter(([k]) => k !== row.id).flatMap(([, v]) => v)
      .filter((y) => y.number != null && key(y) === key(x)).map((y) => y.number);
    if (!farFromPast(x.number, prev)) {
      x.confident = true;
      x.check_reason = null;
    }
  }
  return r;
}

export async function listReports() {
  return (await rows()).map((x) => x.id);
}

// The report exactly as saved, for edits (result indexes stay as saved)
export async function loadRawReport(id) {
  const { data, error } = await (await db()).from("reports").select("data").eq("id", String(id)).single();
  if (error) throw new Error("Report not found");
  return data.data;
}

export async function saveRawReport(id, data) {
  const { error } = await (await db()).from("reports").update({ data }).eq("id", String(id));
  if (error) throw new Error(error.message);
}

export async function deleteReport(id) {
  const supabase = await db();
  const paths = await pagePaths(id);
  if (paths.length) await supabase.storage.from("pages").remove(paths);
  const { error } = await supabase.from("reports").delete().eq("id", String(id));
  if (error) throw new Error(error.message);
}

// The storage paths of a report's page pictures, page 1 first
export async function pagePaths(id) {
  const { data } = await (await db()).from("reports").select("pages").eq("id", String(id)).single();
  return data?.pages || [];
}

// How many page pictures a report has (not only the pages with results)
export async function pageCount(id) {
  return (await rows()).find((x) => x.id === String(id))?.pages?.length || 0;
}
