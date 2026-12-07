import { loadReport, listReports, pageCount as countPages } from "@/lib/store";
import { allResults, groupByTest } from "@/lib/results";
import AddResult from "../../add-result";
import Link from "next/link";
import DeleteReport from "../../delete-report";
import BackLink from "../../back-link";
import EditableResults from "../../editable-results";
import DocumentViewer from "../../document-viewer";
import { formatDate, tidyCase, reportName } from "@/lib/units";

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
          <Link href="/reports">← My reports</Link>
        </p>
      </div>
    );
  }

  const { report: info, results, others } = report;
  const pageCount = await countPages(id);
  // Headings as printed on this report, so an added row groups with its neighbours
  const headings = [...new Set(results.map((r) => r.section_as_printed || r.body_area).filter(Boolean))];
  const testNames = groupByTest(await allResults()).map((t) => t.standard_name).sort();

  return (
    <div className="page">
      <div className="top-bar">
        <BackLink href="/reports">← My reports</BackLink>
      </div>

      <h1>{reportName(info)}</h1>
      <p className="small" style={{ marginTop: 4 }}>
        {[formatDate(info.date) || info.date_as_printed, info.provider, info.doctor]
          .filter(Boolean)
          .map(tidyCase)
          .join(" · ")}
      </p>

      <div style={{ marginTop: 20, display: "grid", gap: 12 }}>
        {pageCount > 0 && (
          <DocumentViewer reportId={id} pageCount={pageCount} />
        )}
      </div>

      <h2>Results ({results.length})</h2>
      {(() => {
        // Build the sections (lab's printed headings when captured, else
        // discipline fallback), then render through ONE edit-mode wrapper.
        if (results.some((r) => r.section_as_printed)) {
          const sections = [];
          for (const r of results) {
            const name = r.section_as_printed || "Other results";
            let section = sections.find((s) => s.title === name);
            if (!section) {
              section = { title: name, rows: [] };
              sections.push(section);
            }
            section.rows.push(r);
          }
          return <EditableResults id={id} pageCount={pageCount} sections={sections} />;
        }
        const sections = [];
        for (const labGroup of LAB_GROUPS) {
          const panels = labGroup.areas
            .map((area) => ({ area, rows: results.filter((r) => r.body_area === area) }))
            .filter((p) => p.rows.length > 0);
          if (panels.length === 0) continue;
          if (panels.length === 1) {
            sections.push({ title: labGroup.title, rows: panels[0].rows });
          } else {
            for (const { area, rows } of panels) {
              sections.push({
                title: labGroup.title,
                subtitle: labGroup.areaTitles[area] || area,
                rows,
              });
            }
          }
        }
        const ungrouped = ungroupedResults(results);
        if (ungrouped.length > 0) sections.push({ title: "Other results", rows: ungrouped });
        return <EditableResults id={id} pageCount={pageCount} sections={sections} />;
      })()}
      <AddResult reportId={id} pageCount={pageCount} headings={headings} testNames={testNames} />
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


