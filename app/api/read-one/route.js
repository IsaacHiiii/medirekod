import { readPage } from "@/lib/ilmu";

// POST /api/read-one — one ILMU vision call for one page image. Called in a
// loop by the client so it can show real per-page progress.
export async function POST(request) {
  try {
    if (!process.env.ILMU_API_KEY) {
      return Response.json({ error: "ILMU_API_KEY is not set in .env.local" });
    }
    const { image } = await request.json();
    if (typeof image !== "string" || !image.startsWith("data:")) {
      return Response.json({ error: "No page image was sent." });
    }
    const json = await readPage(image);
    return Response.json({ json });
  } catch (error) {
    return Response.json({ error: error.message });
  }
}
