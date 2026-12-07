"use client";

import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { majorityUnit, plotNumber, outFlag } from "@/lib/units";

// Small trend graph for Show doctor: ink line, orange dot when that result
// was outside its report's printed range. One unit per line: exact
// conversions only (PRD units rule).
export default function SmallTrend({ readings }) {
  const unit = majorityUnit(readings);
  const data = readings
    .filter((r) => r.number != null)
    .map((r) => ({
      year: r.reportDate?.slice(0, 4),
      value: plotNumber(r, unit),
      out:
        outFlag(r.flag) ||
        (r.number != null &&
          ((r.range_low != null && r.number < r.range_low) ||
            (r.range_high != null && r.number > r.range_high))),
    }))
    .filter((d) => d.value != null);
  if (data.length === 0) return null;

  return (
    <div style={{ width: "100%", height: 110, marginTop: 4 }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -22 }}>
          <XAxis
            dataKey="year"
            tick={{ fill: "var(--muted)", fontSize: 12, fontFamily: "var(--font-mono)" }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <YAxis hide domain={["dataMin - 1", "dataMax + 1"]} />
          <Line
            type="linear"
            dataKey="value"
            stroke="var(--ink)"
            strokeWidth={2}
            isAnimationActive={false}
            dot={(props) => {
              const { cx, cy, payload } = props;
              return (
                <circle
                  key={payload.year}
                  cx={cx}
                  cy={cy}
                  r={4}
                  fill={payload.out ? "var(--orange)" : "var(--ink)"}
                  stroke="none"
                />
              );
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
