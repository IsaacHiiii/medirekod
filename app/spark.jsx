import { majorityUnit, plotNumber, isOutOfRange } from "@/lib/units";

// The tiny graph beside "8 results since 2011" on My tests (design 2): an
// ink line spaced by real date, a dot on the latest result, and an orange
// dot on any result outside its report's printed range. One unit only.
// Decorative: the row's words already say the latest value.
export default function Spark({ readings }) {
  const unit = majorityUnit(readings);
  const pts = readings
    .map((r) => ({ t: Date.parse(r.reportDate), v: plotNumber(r, unit), out: isOutOfRange(r) }))
    .filter((p) => p.v != null && !isNaN(p.t));
  // 1 or 2 points make a stub, not a trend: the words say enough
  if (pts.length < 3) return null;
  const W = 44, H = 24, pad = 3;
  const [t0, t1] = [pts[0].t, pts[pts.length - 1].t];
  const lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v));
  const x = (t) => (t1 === t0 ? W / 2 : pad + ((t - t0) / (t1 - t0)) * (W - 2 * pad));
  const y = (v) => (hi === lo ? H / 2 : H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad));
  const last = pts.length - 1;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ flex: "none", overflow: "visible" }}>
      {pts.length > 1 && (
        <polyline
          points={pts.map((p) => `${x(p.t)},${y(p.v)}`).join(" ")}
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
      {pts.map((p, i) =>
        p.out || i === last ? (
          <circle key={i} cx={x(p.t)} cy={y(p.v)} r="2.5" fill={p.out ? "var(--orange)" : "var(--ink)"} />
        ) : null
      )}
    </svg>
  );
}
