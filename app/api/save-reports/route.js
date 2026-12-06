import { mergePages, splitPageIndexes } from "@/lib/merge";
import { saveReport } from "@/lib/store";

// POST /api/save-reports — takes the pages and their readings, splits them
// into reports by printed date, merges and saves each to private/.
export async function POST(request) {
  try {
    const { pages, jsons } = await request.json();
    if (!Array.isArray(pages) || !Array.isArray(jsons) || pages.length === 0) {
      return Response.json({ error: "Nothing was sent to save." });
    }

    const saved = [];
    const skipped = [];
    for (const idx of splitPageIndexes(jsons)) {
      // Guard, per page: a page with no date, no results and no key lines is
      // not a medical report (a photo, a blank page). Drop it rather than
      // saving an empty entry — even mid-group, where the date-split alone
      // would keep it.
      const kept = idx.filter(
        (i) =>
          jsons[i].report?.date != null ||
          (jsons[i].results || []).length > 0 ||
          (jsons[i].report?.key_lines || []).length > 0
      );
      const dropped = idx.filter((i) => !kept.includes(i));
      if (dropped.length > 0) skipped.push(dropped.map((i) => i + 1));
      if (kept.length === 0) continue;

      const groupJsons = kept.map((i) => jsons[i]);
      const merged = mergePages(
        groupJsons,
        kept.map((i) => pages[i])
      );
      merged.id = await saveReport(
        merged,
        kept.map((i) => pages[i])
      );
      saved.push({ id: merged.id, date: merged.report.date, count: merged.results.length });
    }
    return Response.json({ saved, skipped });
  } catch (error) {
    return Response.json({ saved: { error: error.message } });
  }
}
