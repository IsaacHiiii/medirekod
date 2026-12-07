import { loadRawReport, saveRawReport } from "@/lib/store";
import { mergePages } from "@/lib/merge";
import { checkResults } from "@/lib/checks";
import { allResults } from "@/lib/results";

// POST /api/read-again — replace a saved report's reading with a new one of
// the same pages (read by the client, page by page, through /api/read-one),
// so older reports get the newest reading rules. Results the person typed,
// corrected or added are kept as they are.
export async function POST(request) {
  try {
    const { id, jsons } = await request.json();
    if (!/^\d+$/.test(String(id)) || !Array.isArray(jsons) || jsons.length === 0) {
      return Response.json({ error: "Bad request" }, { status: 400 });
    }
    const old = await loadRawReport(id);
    const merged = mergePages(jsons, []);
    if (!merged.report?.date && !merged.results.length) {
      return Response.json({ error: "Nothing could be read from these pages. The report was left as it was." });
    }

    const mine = (old.results || []).filter((r) => r.corrected_by_person || r.added_by_person);
    const same = (a, b) => a.page === b.page && (a.standard_name === b.standard_name || a.name_as_printed === b.name_as_printed);
    const history = (await allResults()).filter((h) => h.reportId !== String(id));
    const results = checkResults(
      merged.results.filter((r) => !mine.some((m) => same(m, r))),
      history,
      merged.report?.date
    ).map((r) => {
      // a value the person already confirmed, read the same again, stays confirmed
      const ok = (old.results || []).some((o) => o.verified_by_person && same(o, r) && o.value_as_printed === r.value_as_printed);
      return ok ? { ...r, verified_by_person: true, confident: true } : r;
    });
    await saveRawReport(id, {
      ...merged,
      // the date the person may have fixed stays unless the new reading has one
      report: { ...old.report, ...merged.report, date: merged.report?.date || old.report?.date },
      results: [...results, ...mine].map((r, index) => ({ ...r, index })),
    });
    return Response.json({ ok: true, count: results.length + mine.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
