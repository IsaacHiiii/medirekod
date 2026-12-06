import fs from "fs/promises";
import path from "path";

const PAGES_DIR = "private/reports";

// GET /api/page/[id]/[page] — serves one original page image from private/.
export async function GET(request, { params }) {
  const { id, page } = await params;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(page)) {
    return new Response("Bad id", { status: 400 });
  }
  const file = path.join(process.cwd(), PAGES_DIR, id, `page-${page}.jpg`);
  try {
    const image = await fs.readFile(file);
    return new Response(image, {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-store" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
