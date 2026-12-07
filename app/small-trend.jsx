"use client";

import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { majorityUnit, plotNumber, outFlag } from "@/lib/units";

// Small trend graph for Show doctor and the history table (no axis there): ink line, orange dot when that result
// was outside its report's printed range. One unit per line: exact
// conversions only (PRD units rule).
export default function SmallTrend({ readings, height = 110, axis = true }) {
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
    <div style={{ width: "100%", height, marginTop: 4 }}>
      <ResponsiveContainer>
        <LineChart data={data} accessibilityLayer={false} margin={{ top: 6, right: 8, bottom: axis ? 0 : 6, left: 8 }}>
          <XAxis
            hide={!axis}
            dataKey="year"
            interval="preserveStartEnd"
            tick={{ fill: "var(--muted)", fontSize: 12, fontFamily: "var(--font-mono)" }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <YAxis hide domain={["dataMin", "dataMax"]} padding={{ top: 4, bottom: 4 }} />
          <Line
            type="linear"
            dataKey="value"
            stroke="var(--ink)"
            strokeWidth={axis ? 2 : 1.5}
            isAnimationActive={false}
            dot={(props) => {
              const { cx, cy, payload, index } = props;
              // Without an axis (history table) only the latest point and
              // ones outside the range get a dot, so the line stays calm
              if (!axis && !payload.out && index !== data.length - 1) return <g key={index} />;
              return (
                <circle key={index} cx={cx} cy={cy} r={axis ? 4 : 3} fill={payload.out ? "var(--orange)" : "var(--ink)"} stroke="none" />
              );
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
