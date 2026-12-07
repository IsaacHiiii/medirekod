import { db } from "@/lib/supabase";
import { pagePaths } from "@/lib/store";

// POST /api/turn-page — a page picture was turned in the browser and uploaded
// as a new file: put it in the old one's place, then remove the old file.
export async function POST(request) {
  try {
    const { id, page, path } = await request.json();
    if (!/^\d+$/.test(String(id)) || !Number.isInteger(page) || page < 1) {
      return Response.json({ error: "Bad request" }, { status: 400 });
    }
    const supabase = await db();
    const { data: auth } = await supabase.auth.getClaims();
    const uid = auth?.claims?.sub;
    if (!uid || typeof path !== "string" || !path.startsWith(`${uid}/uploads/`)) {
      return Response.json({ error: "That page doesn't belong to this account." }, { status: 403 });
    }
    const pages = await pagePaths(id);
    const old = pages[page - 1];
    if (!old) return Response.json({ error: "Page not found" }, { status: 404 });
    pages[page - 1] = path;
    const { error } = await supabase.from("reports").update({ pages }).eq("id", String(id));
    if (error) throw new Error(error.message);
    // only after the report points at the new picture
    await supabase.storage.from("pages").remove([old]);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
