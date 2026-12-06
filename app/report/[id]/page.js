import { loadReport, listReports } from "@/lib/store";
import Link from "next/link";

export const dynamic = "force-dynamic";

// The results page: every result read from a saved report, for checking
// against the paper. One tap opens the original page it came from.
export default async function ReportPage({ params }) {
  const { id } = await params;
  let report;
  try {
    report = await loadReport(id);
  } catch {
    return (
      <div className="page">
        <h1>Report not found</h1>
        <p style={{ marginTop: 12 }}>
          <Link href="/">Back to saved reports</Link>
        </p>
      </div>
    );
  }

  const { report: info, results, others } = report;
  const pageCount = new Set((results || []).map((r) => r.page)).size;

  return (
    <div className="page">
      <div className="top-bar">
        <Link href="/">← Saved reports</Link>
      </div>

      <h1>{info.title || info.type || "Report"}</h1>
      <p className="small" style={{ marginTop: 4 }}>
        {[info.date_as_printed, info.provider, info.doctor].filter(Boolean).join(" · ")}
      </p>

      <h2>Pages</h2>
      <div className="rows">
        {results && results.length > 0 ? (
          Array.from(
            new Set(results.map((r) => r.page))
          ).map((page) => (
            <div className="row" key={page}>
              <a href={`/api/page/${id}/${page}`} target="_blank" rel="noreferrer">
                {pageCount === 1 ? "Open the page ↗" : `Open page ${page} ↗`}
              </a>
            </div>
          ))
        ) : (
          <div className="row small">No pages were saved.</div>
        )}
      </div>

      <h2>Every result ({results.length})</h2>
      <div className="rows">
        {results.map((r) => (
          <div className="row" key={r.index}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <span style={{ fontWeight: 700 }}>{r.name_as_printed}</span>
              <span
                className="mono"
                style={{ fontSize: 22, fontWeight: 700, whiteSpace: "nowrap" }}
              >
                {r.value_as_printed}
                {r.flag ? <span className="out-of-range"> {r.flag}</span> : null}
              </span>
            </div>
            <div className="small">
              {[
                r.unit_as_printed,
                r.range_as_printed ? `Range ${r.range_as_printed}` : null,
                pageCount > 1 ? `page ${r.page}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
              {!r.confident ? " · please check" : ""}
            </div>
            <div>
              <a href={`/api/page/${id}/${r.page}`} target="_blank" rel="noreferrer" className="small">
                Open the page ↗
              </a>
            </div>
          </div>
        ))}
        {results.length === 0 && (
          <div className="row small">
            No numbers were read from this report. Its key lines are saved below.
          </div>
        )}
      </div>

      {(others.length > 0 || (info.key_lines && info.key_lines.length > 0)) && (
        <>
          <h2>Key lines, word for word</h2>
          <div className="box">
            {(info.key_lines || []).map((line, i) => (
              <p key={i} style={{ marginTop: i > 0 ? 8 : 0 }}>
                {line}
              </p>
            ))}
            {others.map((o, i) => (
              <p key={`o${i}`} style={{ marginTop: 8 }}>
                <strong>
                  {o.title} (page {o.page})
                </strong>
                <br />
                {o.key_lines.join(" ")}
              </p>
            ))}
          </div>
        </>
      )}

      <p className="footer-note">
        Copied from your report as printed. Ask your doctor what the results
        mean. This app keeps your reports in one place. It doesn&apos;t give
        medical advice.
      </p>
    </div>
  );
}

export async function generateStaticParams() {
  return listReports().then((ids) => ids.map((id) => ({ id })));
}
