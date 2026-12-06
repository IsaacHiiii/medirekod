import Link from "next/link";
import { listReports, loadReport } from "@/lib/store";

export const dynamic = "force-dynamic";

// Stage 1 home: a plain list of saved reports so you can open and check each
// one. Becomes the real "My reports" tab in stage 2.
export default async function Home() {
  const ids = await listReports();
  const reports = [];
  for (const id of ids) {
    try {
      const r = await loadReport(id);
      reports.push({ id, ...r.report, count: r.results?.length || 0 });
    } catch {
      // skip unreadable entries
    }
  }
  reports.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  return (
    <div className="page">
      <h1>Saved reports</h1>
      <p className="small" style={{ marginTop: 8 }}>
        {reports.length > 0
          ? `${reports.length} report${reports.length === 1 ? "" : "s"} saved on this laptop. Tap one to see what was read.`
          : "Nothing saved yet. Add your first report below."}
      </p>

      {reports.length > 0 && (
        <div className="rows" style={{ marginTop: 16 }}>
          {reports.map((r) => (
            <div className="row" key={r.id}>
              <Link href={`/report/${r.id}`} style={{ display: "block" }}>
                <strong style={{ fontSize: 18 }}>{r.title || r.type}</strong>
                <div className="small">
                  {[r.date_as_printed, r.provider, `${r.count} results`]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </Link>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 24, display: "grid", gap: 12 }}>
        <Link className="primary-button" href="/add">
          Add a report
        </Link>
      </div>

      <p className="footer-note">
        This app keeps your reports in one place. It doesn&apos;t give medical
        advice.
      </p>
    </div>
  );
}
