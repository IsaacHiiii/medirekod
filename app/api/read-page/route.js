import { listReports } from "@/lib/store";

// GET /api/read-page — lists saved report ids, for quick checks.
export async function GET() {
  return Response.json({ reports: await listReports() });
}
