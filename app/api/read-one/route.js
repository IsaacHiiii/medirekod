import { readPage, verifyPage } from "@/lib/ilmu";

// Reading and checking a page can take a minute; Vercel's free plan allows
// up to 300 s when a route asks for it
export const maxDuration = 300;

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
    // Read, then a second reading confirms each row (READING.md)
    const json = await verifyPage(image, await readPage(image));
    return Response.json({ json });
  } catch (error) {
    return Response.json({ error: error.message });
  }
}
