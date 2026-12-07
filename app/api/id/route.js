import { saveId, loadId } from "@/lib/id";

// POST /api/id — save the Medical ID (Supabase, own row only)
export async function POST(request) {
  try {
    const { profile } = await request.json();
    if (!profile || typeof profile !== "object") {
      return Response.json({ error: "No profile was sent." }, { status: 400 });
    }
    await saveId(profile);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  return Response.json({ profile: await loadId() });
}
