import { loadReport, listReports } from "@/lib/store";
import Link from "next/link";

export const dynamic = "force-dynamic";

// Plain label under each test name: what the test measures, never what the
// value means (show-not-judge). PRD: "ALT — liver".
const PLAIN_NAMES = {
  // Body measurements
  Height: "height",
  Weight: "weight",
  BMI: "body mass index",
  "Body fat": "body fat",
  Waist: "waist",
  "BP systolic": "blood pressure, top number",
  "BP diastolic": "blood pressure, bottom number",
  Pulse: "pulse rate",
  // Sugar
  "Fasting glucose": "blood sugar after fasting",
  HbA1c: "average blood sugar over ~3 months",
  // Cholesterol
  "Total cholesterol": "cholesterol, total",
  HDL: "cholesterol, HDL",
  LDL: "cholesterol, LDL",
  Triglycerides: "blood fats",
  "Total/HDL ratio": "total to HDL ratio",
  // Liver
  Bilirubin: "liver",
  ALP: "liver and bone",
  AST: "liver",
  ALT: "liver",
  GGT: "liver and bile ducts",
  "Total protein": "blood protein",
  Albumin: "blood protein",
  Globulin: "blood protein",
  "Albumin/globulin ratio": "blood protein ratio",
  // Kidney
  Urea: "kidney",
  Creatinine: "kidney",
  Sodium: "blood salt",
  Potassium: "blood salt",
  Chloride: "blood salt",
  Bicarbonate: "blood acid balance",
  "Uric acid": "waste product filtered by the kidney",
  // Bone
  Calcium: "bone and blood",
  Phosphate: "bone and blood",
  // Blood count
  "White blood cells": "infection-fighting cells",
  "Red blood cells": "oxygen-carrying cells",
  Haemoglobin: "oxygen-carrying protein in blood",
  Haematocrit: "share of blood that is red cells",
  MCV: "red cell size",
  MCH: "red cell haemoglobin",
  MCHC: "red cell haemoglobin concentration",
  RDW: "variation in red cell size",
  Platelets: "clotting cells",
  ESR: "inflammation marker",
  // Thyroid
  TSH: "thyroid",
  "Free T4": "thyroid",
  // Tumour markers
  CEA: "a marker sometimes measured in blood",
  AFP: "a marker sometimes measured in blood",
  PSA: "a marker sometimes measured in blood",
  "CA 19-9": "a marker sometimes measured in blood",
  // Infection screening
  VDRL: "a screening test, result is text",
  "Hepatitis A": "a screening test, result is text",
  "Hepatitis B": "a screening test, result is text",
  HIV: "a screening test, result is text",
  "Rheumatoid factor": "a screening test, result is text",
};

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
            {PLAIN_NAMES[r.standard_name] && (
              <div className="small">{PLAIN_NAMES[r.standard_name]}</div>
            )}
            <div className="small" style={{ marginTop: 2 }}>
              {[
                r.unit_as_printed,
                r.range_as_printed ? `Range ${r.range_as_printed}` : null,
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
