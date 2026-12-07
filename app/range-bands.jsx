import { rangeLines, bandParts } from "@/lib/units";

// A graded range as printed: one band per line under the result's unit
// line, label on the left and its numbers beside it ("Negative  < 10")
export default function RangeBands({ text }) {
  const lines = rangeLines(text);
  if (lines.length < 2) return null;
  return (
    <dl className="range-bands small">
      {lines.map((line, i) => {
        const [label, nums] = bandParts(line);
        return (
          <div key={i}>
            <dt>{label}</dt>
            <dd className="mono">{nums}</dd>
          </div>
        );
      })}
    </dl>
  );
}
