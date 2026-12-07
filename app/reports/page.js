import Link from "next/link";
import TabBar from "../TabBar";
import { listReports, loadReport } from "@/lib/store";
import { formatDate, tidyCase, reportName } from "@/lib/units";

export const dynamic = "force-dynamic";

// My reports (design 3): by year, newest first, with date, title, provider,
// doctor if printed, what was saved, and pages.
export default async function MyReportsPage() {
  const reports = [];
  for (const id of await listReports()) {
    try {
      const r = await loadReport(id);
      reports.push({
        id,
        ...r.report,
        count: r.results?.length || 0,
        others: r.others || [],
        pageCount: r.pageCount,
        unsureCount: (r.results || []).filter((x) => !x.confident).length,
      });
    } catch {
      // skip unreadable entries
    }
  }
  reports.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  // Things worth a human check, computed from the data itself
  const checks = [];
  for (const r of reports) {
    if (r.unsureCount > 0) {
      checks.push({
        id: r.id,
        label: `${r.unsureCount} result${r.unsureCount === 1 ? "" : "s"} to check`,
        date: r.date,
      });
    }
    if (!r.date) {
      checks.push({ id: r.id, label: "no date found on the pages", date: null });
    }
    if (!r.provider) {
      checks.push({ id: r.id, label: "no lab or clinic name found", date: r.date });
    }
    if (r.count === 0 && (r.others?.length || 0) === 0 && (r.key_lines?.length || 0) === 0) {
      checks.push({ id: r.id, label: "nothing was read from its pages", date: r.date });
    }
  }

  const byYear = new Map();
  for (const r of reports) {
    const year = r.date?.slice(0, 4) || "No date";
    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year).push(r);
  }


  return (
    <div className="page">
      <h1>My reports</h1>
      {reports.length === 0 && (
        <p className="small" style={{ marginTop: 8 }}>Nothing saved yet.</p>
      )}

      <div style={{ marginTop: 16 }}>
        <Link className="primary-button" href="/add">
          Add a report
        </Link>
      </div>

      {checks.length > 0 && (
        <div className="strong-box" style={{ marginTop: 24 }}>
          {/* Same blue dot as the My reports tab, so the two read as one signal */}
          <h2 style={{ fontSize: 22, display: "flex", alignItems: "center", gap: 10, margin: 0, padding: 0, border: "none" }}>
            <span
              aria-hidden="true"
              style={{ width: 12, height: 12, borderRadius: "50%", background: "var(--blue)", flex: "none" }}
            />
            Check these ({checks.length})
          </h2>
          <p style={{ marginTop: 4 }}>Compare these with the paper report.</p>
          {checks.map((c, i) => (
            <Link
              key={i}
              href={`/report/${c.id}`}
              className="secondary-button"
              style={{ marginTop: 12, justifyContent: "space-between", padding: "8px 16px", textAlign: "left" }}
            >
              <span>
                {c.date && <span className="mono">{c.date.slice(0, 4)} · </span>}
                {c.label}
              </span>
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      )}

      {[...byYear.entries()].map(([year, list]) => (
        <div key={year}>
          <h2 className="mono" style={{ marginTop: 24 }}>{year}</h2>
          <div className="rows">
            {list.map((r) => (
              <Link
                key={r.id}
                href={`/report/${r.id}`}
                className="row"
                style={{ display: "block" }}
              >
                <strong style={{ fontSize: 18 }}>{reportName(r)}</strong>
                <div className="small">
                  {[
                    // year is in the heading above
                    formatDate(r.date)?.replace(/ \d{4}$/, ""),
                    [r.provider, r.doctor].filter(Boolean).map(tidyCase).join(", "),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
                <div className="small">
                  {describeSaved(r)}
                </div>
                {r.unsureCount > 0 && (
                  <div style={{ fontWeight: 800, fontSize: 15, marginTop: 4 }}>
                    {r.unsureCount} result{r.unsureCount === 1 ? "" : "s"} to check →
                  </div>
                )}
              </Link>
            ))}
          </div>
        </div>
      ))}

      <p className="footer-note">
        This app keeps your reports in one place. It doesn&apos;t give medical
        advice.
      </p>
      <TabBar active="reports" />
    </div>
  );
}

function describeSaved(r) {
  const parts = [];
  if (r.count > 0) parts.push(`${r.count} results`);
  if (r.others.length > 0)
    parts.push(`${r.others.length} other report${r.others.length === 1 ? "" : "s"}`);
  if (r.key_lines?.length > 0 && r.count === 0 && r.others.length === 0)
    parts.push("Notes only");
  return parts.join(", ");
}
