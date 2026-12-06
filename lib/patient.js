import { listReports, loadReport } from "./store";

// Patient details printed on report headers, gathered across all saved
// reports. Only what is actually printed is ever suggested; disagreements
// are surfaced so the person decides (show-not-judge).
export async function patientFromReports() {
  const values = { name: new Map(), age: new Map(), sex: new Map(), blood_type: new Map() };
  for (const id of await listReports()) {
    let r;
    try {
      r = await loadReport(id);
    } catch {
      continue;
    }
    const p = r.report?.patient;
    if (!p) continue;
    for (const field of Object.keys(values)) {
      const v = p[field];
      if (v != null && String(v).trim() !== "") {
        // "M" and "Male" print the same thing; count them together
        const key = normalize(field, String(v).trim());
        values[field].set(key, (values[field].get(key) || 0) + 1);
      }
    }
  }

  const out = {};
  for (const [field, counts] of Object.entries(values)) {
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    if (sorted.length === 0) continue;
    out[field] = {
      // Most common printed value; alternatives listed when reports disagree
      value: normalize(field, sorted[0][0]),
      alternatives: sorted.slice(1).map(([v]) => normalize(field, v)),
      reports: sorted[0][1],
    };
  }
  return out;
}

function normalize(field, v) {
  if (field === "sex") {
    const s = v.toUpperCase();
    if (s.startsWith("M")) return "Male";
    if (s.startsWith("F")) return "Female";
    return v;
  }
  return v;
}
