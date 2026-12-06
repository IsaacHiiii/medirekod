import { savePins } from "@/lib/pins";

// POST /api/pins — add or remove a pinned test for Show doctor.
export async function POST(request) {
  try {
    const { test, action } = await request.json(); // action: "add" | "remove"
    if (typeof test !== "string") {
      return Response.json({ error: "No test name was sent." }, { status: 400 });
    }
    const { loadPins } = await import("@/lib/pins");
    const pins = await loadPins();
    const next =
      action === "remove"
        ? pins.filter((p) => p !== test)
        : pins.includes(test)
          ? pins
          : [...pins, test];
    await savePins(next);
    return Response.json({ pins: next });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
