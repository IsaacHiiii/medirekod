import { rangeLines } from "@/lib/units";

// A graded range as printed: one band per line, under the result's unit line
export default function RangeBands({ text }) {
  const lines = rangeLines(text);
  if (lines.length < 2) return null;
  return (
    <div className="small" style={{ marginTop: 4, paddingLeft: 10, borderLeft: "2px solid var(--border)" }}>
      {lines.map((line, i) => (
        <div key={i}>{line}</div>
      ))}
    </div>
  );
}
