import Link from "next/link";
import TabBar from "../TabBar";
import { listReports, loadReport } from "@/lib/store";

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
        label: `${r.unsureCount} value${r.unsureCount === 1 ? "" : "s"} the AI wasn&apos;t sure it read right`,
        date: r.date,
      });
    }
    if (!r.date) {
      checks.push({ id: r.id, label: "no date was read — check the page and re-add if needed", date: null });
    }
    if (!r.provider) {
      checks.push({ id: r.id, label: "no lab or clinic name was read", date: r.date });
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

  const first = reports[reports.length - 1]?.date?.slice(0, 4);
  const last = reports[0]?.date?.slice(0, 4);

  return (
    <div className="page">
      <h1>My reports</h1>
      <p className="small" style={{ marginTop: 8 }}>
        {reports.length > 0
          ? `${reports.length} reports, ${first} to ${last}.`
          : "Nothing saved yet."}
      </p>

      <div style={{ marginTop: 16 }}>
        <Link className="primary-button" href="/add">
          + Add a report
        </Link>
      </div>

      {checks.length > 0 && (
        <div
          className="box"
          style={{ marginTop: 24, borderColor: "var(--orange)" }}
        >
          <strong>Check these — {checks.length} thing{checks.length === 1 ? "" : "s"} to look over</strong>
          {checks.map((c, i) => (
            <Link
              key={i}
              href={`/report/${c.id}`}
              style={{ display: "block", marginTop: 8 }}
            >
              {c.date && <span className="mono small">{c.date.slice(0, 4)} · </span>}
              {c.label} →
            </Link>
          ))}
          <p className="small" style={{ marginTop: 8 }}>
            Tap any line to see that report. These aren&apos;t errors — they&apos;re
            the places where the reading deserves your eyes.
          </p>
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
                <strong style={{ fontSize: 18 }}>
                  <span className="mono">{formatDayMonth(r.date)}</span>{" "}
                  {r.title || r.type}
                </strong>
                <div className="small">
                  {[r.provider, r.doctor].filter(Boolean).join(", ")}
                </div>
                <div className="small">
                  {describeSaved(r)}
                </div>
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

function formatDayMonth(date) {
  if (!date) return "";
  const [, m, d] = date.split("-");
  return `${d} ${MONTHS[Number(m) - 1]}`;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function describeSaved(r) {
  const parts = [];
  if (r.count > 0) parts.push(`${r.count} results`);
  if (r.others.length > 0)
    parts.push(`${r.others.length} other report${r.others.length === 1 ? "" : "s"}, kept word for word`);
  if (r.key_lines?.length > 0 && r.count === 0 && r.others.length === 0)
    parts.push("saved word for word");
  return parts.join(" and ");
}
