"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceArea,
  ReferenceLine,
} from "recharts";
import { majorityUnit, plotNumber, formatDate, outFlag } from "@/lib/units";

// Trend graph: ink line with dots, orange dot for out-of-range results,
// a shaded band only when every report printed the same plain range, and a
// dashed blue line where a medicine started (PRD design rules). Values are
// plotted in one unit: exact conversions only, otherwise that reading is
// left off the line rather than mixed (PRD units rule).
export default function TrendChart({ readings, medicineStarts = [] }) {
  const unit = majorityUnit(readings);
  const data = readings
    .filter((r) => r.number != null)
    .map((r) => ({
      // Numeric timestamp: the time axis needs numbers, not date strings
      date: new Date((r.reportDate || "") + "T00:00:00").getTime(),
      reportDate: r.reportDate,
      value: plotNumber(r, unit),
      printed: r.value_as_printed,
      printedUnit: r.unit_as_printed || "",
      out: outFlag(r.flag) || outByRange(r), // same rule as isOutOfRange in lib/results.js
    }))
    .filter((d) => d.value != null && !isNaN(d.date));

  if (data.length === 0) return null; // text results: no graph

  // Plain range printed on every reading, exactly the same: shade it
  const sameRange =
    data.length > 0 &&
    readings.every((r) => r.range_low != null || r.range_high != null) &&
    new Set(readings.map((r) => `${r.range_low}|${r.range_high}`)).size === 1;

  const lows = readings.map((r) => r.range_low).filter((v) => v != null);
  const highs = readings.map((r) => r.range_high).filter((v) => v != null);
  const rangeLow = sameRange && lows.length ? Math.min(...lows) : null;
  const rangeHigh = sameRange && highs.length ? Math.max(...highs) : null;

  const values = data.map((d) => d.value);
  // Breathing room: at least 10% of the data span (min 1 tick-step) above
  // and below the line, so dots never hug the graph edges
  let domainMin = Math.min(...values);
  let domainMax = Math.max(...values);
  if (rangeLow != null) domainMin = Math.min(domainMin, rangeLow);
  if (rangeHigh != null) domainMax = Math.max(domainMax, rangeHigh);
  const dataSpan = domainMax - domainMin || 1;
  domainMin -= dataSpan * 0.12;
  domainMax += dataSpan * 0.12;

  // Round ticks: the axis marks step by a clean 1/2/5×10^k value, so the
  // labels are readable numbers from the data's own scale (no 693/997 midpoints)
  const step = niceStep((domainMax - domainMin) / 4);
  // No negative axis for results that are never below zero (TSH, counts)
  const floor = Math.min(...values, rangeLow ?? Infinity) >= 0 ? 0 : -Infinity;
  const tickMin = Math.max(floor, Math.floor(domainMin / step) * step);
  const tickMax = Math.ceil(domainMax / step) * step;
  const ticks = [];
  for (let t = tickMin; t <= tickMax + 1e-9; t += step) ticks.push(round(t));
  // Every label with the step's decimals (9.0, 9.2 … 10.0), never "10" beside "9.6"
  const decimals = (String(+step.toFixed(6)).split(".")[1] || "").length;
  const tickLabel = (v) => (Math.abs(v) < step / 2 ? 0 : v).toFixed(decimals);

  // Time axis: years positioned by real date, so missing years show as
  // honest gaps and the line is framed by the axis (not hugging edges)
  const dates = data.map((d) => d.date).filter((t) => !isNaN(t));
  const firstYear = new Date(Math.min(...dates)).getFullYear();
  const lastYear = new Date(Math.max(...dates)).getFullYear();
  const yearTicks = [];
  for (let y = firstYear; y <= lastYear; y++) yearTicks.push(new Date(y, 5, 1).getTime());
  // Frame the data with half a year of margin on each side
  const timeDomain = [
    new Date(firstYear, 5, 1).getTime() - 180 * 86400000,
    new Date(lastYear, 5, 1).getTime() + 180 * 86400000,
  ];

  return (
    <figure
      aria-label={`Graph of ${data.length} result${data.length === 1 ? "" : "s"} from ${firstYear} to ${lastYear}${unit ? `, in ${unit}` : ""}. Every result is listed below the graph.`}
    >
      {unit && (
        <figcaption className="small mono" style={{ marginBottom: 4 }}>
          {unit}
        </figcaption>
      )}
      <div style={{ width: "100%", height: 220 }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: 0 }}>
          {sameRange && rangeLow != null && rangeHigh != null && (
            <ReferenceArea
              y1={rangeLow}
              y2={rangeHigh}
              fill="var(--band)"
              stroke="var(--band-edge)"
              strokeDasharray="4 4"
              fillOpacity={1}
            />
          )}
          {medicineStarts.map((m) => (
            <ReferenceLine
              key={m.date}
              x={m.date}
              stroke="var(--blue)"
              strokeDasharray="6 4"
            />
          ))}
          <XAxis
            dataKey="date"
            type="number"
            scale="time"
            domain={timeDomain}
            ticks={yearTicks}
            tickFormatter={(v) => String(new Date(v).getFullYear())}
            tick={{ fill: "var(--muted)", fontSize: 14, fontFamily: "var(--font-mono)" }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <YAxis
            domain={[ticks[0], ticks[ticks.length - 1]]}
            interval={0}
            ticks={ticks}
            tick={{ fill: "var(--muted)", fontSize: 14, fontFamily: "var(--font-mono)" }}
            axisLine={false}
            tickLine={false}
            // Just wide enough for the longest label, so the graph sits centred
            width={Math.max(...ticks.map((t) => tickLabel(t).length)) * 9 + 12}
            tickFormatter={tickLabel}
          />
          <Tooltip content={<ResultTip />} cursor={false} />
          {/* Straight lines: a curve would draw values no report printed */}
          <Line
            type="linear"
            dataKey="value"
            stroke="var(--ink)"
            strokeWidth={2}
            isAnimationActive={false}
            dot={(p) => <Dot key={p.index} {...p} />}
            activeDot={(p) => <Dot {...p} active />}
          />
        </LineChart>
      </ResponsiveContainer>
      </div>
    </figure>
  );
}

// Orange and larger when outside its report's printed range (design rule:
// orange means only that), so size carries the meaning too, not colour alone
function Dot({ cx, cy, payload, active }) {
  if (cx == null || cy == null) return null;
  const r = (payload.out ? 6 : 4) + (active ? 2 : 0);
  return (
    <circle
      cx={cx}
      cy={cy}
      r={r}
      fill={payload.out ? "var(--orange)" : "var(--ink)"}
      stroke="var(--sheet)"
      strokeWidth={active ? 2 : 0}
    />
  );
}

// What a tap shows: the full date, the value exactly as printed, and the
// range status in the report's own terms
function ResultTip({ active, payload }) {
  const d = active && payload?.[0]?.payload;
  if (!d) return null;
  return (
    <div
      style={{
        background: "var(--sheet)",
        border: "1px solid var(--border)",
        borderRadius: 6,
        padding: "8px 12px",
      }}
    >
      <div className="small">{formatDate(d.reportDate)}</div>
      <div
        className="mono"
        style={{ fontSize: 20, fontWeight: 700, color: d.out ? "var(--orange)" : "var(--ink)" }}
      >
        {d.printed} <span style={{ fontSize: 15, color: "var(--muted)" }}>{d.printedUnit}</span>
      </div>
      {d.out && (
        <div className="small" style={{ color: "var(--orange)", fontWeight: 700 }}>
          Outside the lab&apos;s range
        </div>
      )}
    </div>
  );
}

function outByRange(r) {
  if (r.number == null) return false;
  if (r.range_low != null && r.number < r.range_low) return true;
  if (r.range_high != null && r.number > r.range_high) return true;
  return false;
}

// A clean axis step (1, 2, 2.5, 5 × 10^k) for the requested rough step
function niceStep(rough) {
  if (!isFinite(rough) || rough <= 0) return 1;
  const exp = Math.floor(Math.log10(rough));
  const base = rough / Math.pow(10, exp);
  const nice = base <= 1 ? 1 : base <= 2 ? 2 : base <= 2.5 ? 2.5 : base <= 5 ? 5 : 10;
  return nice * Math.pow(10, exp);
}

// Trim float noise (0.050000000000001) for display
function round(v) {
  return Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 100) / 100;
}
