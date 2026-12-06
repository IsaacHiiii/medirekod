import { loadReport, listReports } from "@/lib/store";
import Link from "next/link";

export const dynamic = "force-dynamic";

// Results are grouped by the body area the reading assigned (PRD → Data),
// in the PRD's own order, with friendly group titles.
const GROUP_ORDER = [
  "Body measurements",
  "Sugar",
  "Cholesterol",
  "Liver",
  "Kidney",
  "Bone",
  "Blood count",
  "Thyroid",
  "Tumour markers",
  "Urine and stool",
  "Infection screening",
];

const GROUP_TITLES = {
  "Body measurements": "Body measurements",
  Sugar: "Sugar",
  Cholesterol: "Cholesterol",
  Liver: "Liver profile",
  Kidney: "Kidney profile",
  Bone: "Bone and minerals",
  "Blood count": "Blood count",
  Thyroid: "Thyroid",
  "Tumour markers": "Tumour markers",
  "Urine and stool": "Urine and stool",
  "Infection screening": "Infection screening",
};

function UNGROUPED(results) {
  return results.filter((r) => !GROUP_ORDER.includes(r.body_area)).length;
}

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

      <div style={{ marginTop: 20, display: "grid", gap: 12 }}>
        {(results?.length || 0) > 0 && (
          <a className="primary-button" href={`/api/page/${id}/1`} target="_blank" rel="noreferrer">
            Open the document
          </a>
        )}
      </div>

      <h2>Results ({results.length})</h2>
      {GROUP_ORDER.map((area) => {
        const group = results.filter((r) => r.body_area === area);
        if (group.length === 0) return null;
        return (
          <div key={area}>
            <h3
              style={{
                marginTop: 16,
                marginBottom: 4,
                fontWeight: 800,
                fontSize: 18,
              }}
            >
              {GROUP_TITLES[area] || area}
            </h3>
            <div className="rows">
              {group.map((r) => (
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
                  <div className="small" style={{ marginTop: 2 }}>
                    {[
                      r.unit_as_printed,
                      r.range_as_printed ? `Lab range ${r.range_as_printed}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    {!r.confident ? " · please check" : ""}
                  </div>
                  <div style={{ marginTop: 4 }}>
                    <a href={`/api/page/${id}/${r.page}`} target="_blank" rel="noreferrer" className="small">
                      {pageCount > 1 ? `See page ${r.page} ↗` : "See the original page ↗"}
                    </a>                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      {UNGROUPED(results) > 0 && (
        <>
          <h3 style={{ marginTop: 16, marginBottom: 4, fontWeight: 800, fontSize: 18 }}>
            Other results
          </h3>
          <div className="rows">
            {results
              .filter((r) => !GROUP_ORDER.includes(r.body_area))
              .map((r) => (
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
                  <div className="small" style={{ marginTop: 2 }}>
                    {[
                      r.unit_as_printed,
                      r.range_as_printed ? `Lab range ${r.range_as_printed}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    {!r.confident ? " · please check" : ""}
                  </div>
                  <div style={{ marginTop: 4 }}>
                    <a href={`/api/page/${id}/${r.page}`} target="_blank" rel="noreferrer" className="small">
                      {pageCount > 1 ? `See page ${r.page} ↗` : "See the original page ↗"}
                    </a>
                  </div>
                </div>
              ))}
          </div>
        </>
      )}
      {results.length === 0 && (
        <p className="small">
          No numbers were read from this report. Its key lines are saved below.
        </p>
      )}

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
