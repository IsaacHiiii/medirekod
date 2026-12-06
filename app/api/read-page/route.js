import { readPage } from "@/lib/ilmu";
import { mergePages } from "@/lib/merge";
import { saveReport, loadReport, listReports } from "@/lib/store";

// POST /api/read-page — reads every page image with the ILMU vision model,
// merges the pages, and (save: true) writes the report to private/.
export async function POST(request) {
  try {
    if (!process.env.ILMU_API_KEY) {
      return Response.json({ error: "ILMU_API_KEY is not set in .env.local" });
    }
    const { pages, save } = await request.json();
    if (!Array.isArray(pages) || pages.length === 0) {
      return Response.json({ error: "No pages were sent." });
    }

    const pageJsons = [];
    for (const image of pages) {
      pageJsons.push(await readPage(image));
    }

    const merged = mergePages(pageJsons, pages);
    if (save) {
      merged.id = await saveReport(merged, pages);
    }
    return Response.json(merged);
  } catch (error) {
    return Response.json({ error: error.message });
  }
}

// GET /api/read-page — lists saved report ids, for quick checks.
export async function GET() {
  return Response.json({ reports: await listReports() });
}
