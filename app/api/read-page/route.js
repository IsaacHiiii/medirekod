import { saveChecked } from "@/lib/checks";
import { readPage, verifyPage } from "@/lib/ilmu";
import { mergePages, splitPageIndexes } from "@/lib/merge";
import { listReports } from "@/lib/store";

// POST /api/read-page — reads every page image with the ILMU vision model,
// splits the pages into separate reports by printed date, merges each group
// and saves it to private/. Returns the first saved report; the client then
// opens the saved-reports list.
export async function POST(request) {
  try {
    if (!process.env.ILMU_API_KEY) {
      return Response.json({ error: "ILMU_API_KEY is not set in .env.local" });
    }
    const { pages } = await request.json();
    if (!Array.isArray(pages) || pages.length === 0) {
      return Response.json({ error: "No pages were sent." });
    }

    const pageJsons = [];
    for (const image of pages) {
      pageJsons.push(await verifyPage(image, await readPage(image)));
    }

    const saved = [];
    for (const idx of splitPageIndexes(pageJsons)) {
      const merged = mergePages(
        idx.map((i) => pageJsons[i]),
        idx.map((i) => pages[i])
      );
      // Page numbers are within the group, 1..n
      merged.id = await saveChecked(merged, idx.map((i) => pages[i]));
      saved.push({ id: merged.id, date: merged.report.date, count: merged.results.length });
    }

    return Response.json({ saved });
  } catch (error) {
    return Response.json({ error: error.message });
  }
}

// GET /api/read-page — lists saved report ids, for quick checks.
export async function GET() {
  return Response.json({ reports: await listReports() });
}
