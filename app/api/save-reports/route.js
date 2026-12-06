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
    for (const idx of splitPageIndexes(jsons)) {
      const merged = mergePages(
        idx.map((i) => jsons[i]),
        idx.map((i) => pages[i])
      );
      merged.id = await saveReport(
        merged,
        idx.map((i) => pages[i])
      );
      saved.push({ id: merged.id, date: merged.report.date, count: merged.results.length });
    }
    return Response.json({ saved });
  } catch (error) {
    return Response.json({ saved: { error: error.message } });
  }
}
