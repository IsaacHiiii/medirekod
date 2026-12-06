import { loadReport, listReports } from "@/lib/store";
import Link from "next/link";
import DeleteReport from "../../delete-report";
import BackLink from "../../back-link";
import ConfirmValue from "../../confirm-value";
import EditValue from "../../edit-value";

export const dynamic = "force-dynamic";

// Results grouped by lab discipline, the way labs print their panels.
// Each discipline lists its panels (body areas from the reading) in order.
const LAB_GROUPS = [
  {
    title: "Haematology",
    areas: ["Blood count"],
    areaTitles: { "Blood count": "Full blood count" },
  },
  {
    title: "Biochemistry",
    areas: [
      "Sugar",
      "Cholesterol",
      "Liver",
      "Kidney",
      "Bone",
      "Thyroid",
      "Tumour markers",
    ],
    areaTitles: {
      Sugar: "Sugar",
      Cholesterol: "Cholesterol",
      Liver: "Liver profile",
      Kidney: "Kidney profile",
      Bone: "Bone and minerals",
      Thyroid: "Thyroid",
      "Tumour markers": "Tumour markers",
    },
  },
  {
    title: "Urinalysis",
    areas: ["Urine and stool"],
    areaTitles: { "Urine and stool": "Urine and stool" },
  },
  {
    title: "Serology",
    areas: ["Infection screening"],
    areaTitles: { "Infection screening": "Infection screening" },
  },
  {
    title: "Body measurements",
    areas: ["Body measurements"],
    areaTitles: { "Body measurements": "Body measurements" },
  },
];

const ALL_AREAS = LAB_GROUPS.flatMap((g) => g.areas);

function ungroupedResults(results) {
  return results.filter((r) => !ALL_AREAS.includes(r.body_area));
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
        <BackLink href="/">← Back</BackLink>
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
      {results.some((r) => r.section_as_printed) ? (
        // Grouped by the lab's own printed section headings, in page order
        (() => {
          const sections = [];
          for (const r of results) {
            const name = r.section_as_printed || "Other results";
            let section = sections.find((s) => s.name === name);
            if (!section) {
              section = { name, rows: [] };
              sections.push(section);
            }
            section.rows.push(r);
          }
          return sections.map((section) => (
            <div key={section.name}>
              <h3
                style={{
                  marginTop: 20,
                  marginBottom: 4,
                  fontWeight: 800,
                  fontSize: 18,
                  paddingBottom: 4,
                  borderBottom: "2px solid var(--ink)",
                }}
              >
                {section.name}
              </h3>
              <div className="rows">
                {section.rows.map((r) => (
                  <ResultRow key={r.index} r={r} id={id} pageCount={pageCount} />
                ))}
              </div>
            </div>
          ));
        })()
      ) : (
        // Fallback for reports read before sections were captured: grouped
        // by lab discipline derived from the body area
        <>
          {LAB_GROUPS.map((labGroup) => {
            const panels = labGroup.areas
              .map((area) => ({ area, rows: results.filter((r) => r.body_area === area) }))
              .filter((p) => p.rows.length > 0);
            if (panels.length === 0) return null;
            return (
              <div key={labGroup.title}>
                <h3
                  style={{
                    marginTop: 20,
                    marginBottom: 4,
                    fontWeight: 800,
                    fontSize: 18,
                    paddingBottom: 4,
                    borderBottom: "2px solid var(--ink)",
                  }}
                >
                  {labGroup.title}
                </h3>
                {panels.map(({ area, rows }) => (
                  <div key={area} style={{ marginTop: 6 }}>
                    {panels.length > 1 && (
                      <div className="small" style={{ fontWeight: 700, marginBottom: 4 }}>
                        {labGroup.areaTitles[area] || area}
                      </div>
                    )}
                    <div className="rows">
                      {rows.map((r) => (
                        <ResultRow key={r.index} r={r} id={id} pageCount={pageCount} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
          {ungroupedResults(results).length > 0 && (
            <>
              <h3
                style={{
                  marginTop: 20,
                  marginBottom: 4,
                  fontWeight: 800,
                  fontSize: 18,
                  paddingBottom: 4,
                  borderBottom: "2px solid var(--ink)",
                }}
              >
                Other results
              </h3>
              <div className="rows">
                {ungroupedResults(results).map((r) => (
                  <ResultRow key={r.index} r={r} id={id} pageCount={pageCount} />
                ))}
              </div>
            </>
          )}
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

      <div style={{ marginTop: 24, textAlign: "center" }}>
        <DeleteReport id={id} />
      </div>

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

function ResultRow({ r, id, pageCount }) {
  const unsure = !r.confident;
  return (
    <div className="row" style={unsure ? { borderLeft: "3px solid var(--orange)", paddingLeft: 12 } : null}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <span style={{ fontWeight: 700 }}>{r.name_as_printed}</span>
        <span
          className="mono"
          style={{ fontSize: 22, fontWeight: 700, whiteSpace: "nowrap" }}
        >
          {r.value_as_printed ?? (
            <span className="small" style={{ color: "var(--orange)", fontWeight: 700 }}>
              no value read
            </span>
          )}
          {r.flag ? <span className="out-of-range"> {r.flag}</span> : null}
        </span>
      </div>
      <div className="small" style={{ marginTop: 2 }}>
        {[
          r.unit_as_printed,
          r.range_as_printed ? `Reference ${r.range_as_printed}` : null,
        ]
          .filter(Boolean)
          .join(" · ")}
        {r.corrected_by_person ? (
          <span style={{ color: "var(--blue)", fontWeight: 700 }}>
            {" "}· corrected by you (AI read:{" "}
            <span className="mono">
              {r.original_value?.value_as_printed} {r.original_value?.unit_as_printed}
            </span>
            )
          </span>
        ) : r.verified_by_person ? (
          <span style={{ color: "var(--blue)", fontWeight: 700 }}>
            {" "}· you checked the paper
          </span>
        ) : unsure ? (
          <span style={{ color: "var(--orange)", fontWeight: 700 }}>
            {" "}· the AI wasn&apos;t sure — check the page
          </span>
        ) : null}
      </div>
      <div style={{ marginTop: 4, display: "flex", gap: 12, alignItems: "center" }}>
        <a
          href={`/api/page/${id}/${r.page}`}
          target="_blank"
          rel="noreferrer"
          className="small"
        >
          {pageCount > 1 ? `See page ${r.page} ↗` : "See the original page ↗"}
        </a>
        <EditValue reportId={id} r={r} />
      </div>
      {unsure && <ConfirmValue reportId={id} resultIndex={r.index} />}
    </div>
  );
}
