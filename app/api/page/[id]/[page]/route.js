import { db } from "@/lib/supabase";
import { pagePaths } from "@/lib/store";

// GET /api/page/[id]/[page] — opens one original page picture through a
// short-lived signed link to the private "pages" bucket (own files only).
export async function GET(request, { params }) {
  const { id, page } = await params;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(page)) {
    return new Response("Bad id", { status: 400 });
  }
  const path = (await pagePaths(id))[Number(page) - 1];
  if (!path) return new Response("Not found", { status: 404 });
  const { data, error } = await (await db()).storage.from("pages").createSignedUrl(path, 60);
  if (error) return new Response("Not found", { status: 404 });
  return Response.redirect(data.signedUrl, 302);
}
