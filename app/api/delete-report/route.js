import { deleteReport } from "@/lib/store";

// POST /api/delete-report — remove one report, its values and page images.
export async function POST(request) {
  try {
    const { id } = await request.json();
    if (!/^\d+$/.test(id)) {
      return Response.json({ error: "Bad report id" }, { status: 400 });
    }
    await deleteReport(id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
