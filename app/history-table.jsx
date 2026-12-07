"use client";

import { useEffect, useRef, useState } from "react";
import { rangeLines } from "@/lib/units";

// "20 Jul" over "2026": a checkup date short enough for a column
const shortDate = (d) => {
  const t = new Date(d + "T00:00:00");
  return [t.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), d.slice(0, 4)];
};

// Clean axis ticks (5, 10, 20, 25, 50 … steps) around the values
function niceTicks(lo, hi, count = 5) {
  if (hi === lo) {
    const pad = Math.abs(lo) * 0.2 || 1;
    lo -= pad / 2;
    hi += pad / 2;
  }
  const pad = (hi - lo) * 0.14;
  let min = lo - pad;
  const max = hi + pad;
  if (lo >= 0 && min < 0) min = 0;
  const raw = (max - min) / (count - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => s >= raw);
  const ticks = [];
  for (let v = Math.floor(min / step) * step; v <= Math.ceil(max / step) * step + step * 0.001; v += step)
    ticks.push(Number(v.toFixed(6)));
  return ticks;
}

// Points oldest -> newest, evenly spaced by checkup (as in the table)
function points(row) {
  return [...row.cells].reverse().map((c, i) => (c?.plot != null ? { i, v: c.plot, out: c.out, label: c.value } : null));
}

function MiniChart({ row, n }) {
  const W = 64, H = 28, px = 5, py = 5;
  const pts = points(row).filter(Boolean);
  const vs = pts.map((p) => p.v);
  const lo = Math.min(...vs), span = Math.max(...vs) - lo || 1;
  const x = (i) => px + (i / Math.max(n - 1, 1)) * (W - px * 2);
  const y = (v) => H - py - ((v - lo) / span) * (H - py * 2);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ display: "block", overflow: "visible" }}>
      <line x1={2} y1={H - 1} x2={W - 2} y2={H - 1} stroke="var(--rule)" />
      <polyline points={pts.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")} fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p) => (
        <circle key={p.i} cx={x(p.i)} cy={y(p.v)} r="2.2" fill={p.out ? "var(--orange)" : "var(--ink)"} />
      ))}
    </svg>
  );
}

function BigChart({ row, dates, showRange, showLabels }) {
  const W = 360, H = 210, m = { top: 22, right: 16, bottom: 30, left: 44 };
  const pw = W - m.left - m.right, ph = H - m.top - m.bottom;
  const all = points(row);
  const pts = all.filter(Boolean);
  let lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v));
  if (showRange) {
    if (row.low != null) lo = Math.min(lo, row.low);
    if (row.high != null) hi = Math.max(hi, row.high);
  }
  const ticks = niceTicks(lo, hi);
  const t0 = ticks[0], t1 = ticks[ticks.length - 1];
  const inset = 18; // first and last points clear of the axis numbers
  const x = (i) => m.left + inset + (i / Math.max(dates.length - 1, 1)) * (pw - inset * 2);
  const y = (v) => m.top + ph - ((v - t0) / (t1 - t0 || 1)) * ph;
  const years = [...dates].reverse().map((d) => d.slice(0, 4));
  const limit = (v, text) => (
    <g>
      <line x1={m.left} x2={W - m.right} y1={y(v)} y2={y(v)} stroke="var(--blue)" strokeWidth="1.2" strokeDasharray="5 4" />
      {/* left of the first point, with a paper halo so a dot never hides it */}
      <text x={m.left + 4} y={y(v) - 5} fontSize="10" fill="var(--blue)" className="mono" stroke="var(--paper)" strokeWidth="3" paintOrder="stroke">{text} {v}</text>
    </g>
  );
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${row.name} over your last ${dates.length} checkups`} style={{ width: "100%", height: "auto", display: "block" }}>
      <text x={m.left - 8} y={12} textAnchor="end" fontSize="11" fontWeight="700" fill="var(--muted)" className="mono">{row.unit}</text>
      {ticks.map((t, i) => (
        <g key={t}>
          <line x1={m.left} x2={W - m.right} y1={y(t)} y2={y(t)} stroke={i === 0 ? "var(--band-edge)" : "var(--rule)"} />
          <text x={m.left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)" className="mono">{t}</text>
        </g>
      ))}
      {showRange && row.high != null && limit(row.high, "Printed top")}
      {showRange && row.low != null && limit(row.low, "Printed bottom")}
      {years.map((yr, i) => (
        <text key={i} x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--ink)" className="mono">{yr}</text>
      ))}
      <polyline points={pts.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p) => {
        const ly = y(p.v) - 10 < m.top ? y(p.v) + 17 : y(p.v) - 10;
        return (
          <g key={p.i}>
            {showLabels && (
              <text x={x(p.i)} y={ly} textAnchor="middle" fontSize="11" fontWeight="700" fill={p.out ? "var(--orange)" : "var(--ink)"} className="mono">{p.label}</text>
            )}
            <circle cx={x(p.i)} cy={y(p.v)} r="4" fill={p.out ? "var(--orange)" : "var(--ink)"} stroke="var(--sheet)" strokeWidth="1.5" />
          </g>
        );
      })}
    </svg>
  );
}

// The printed range: short ones as they are; a long one shows two short
// lines and a "More" button that opens it in full, in place
const LINE = 16; // characters that fit the column's width
function RangeCell({ text }) {
  const [open, setOpen] = useState(false);
  if (!text) return <td className="history-range mono">—</td>;
  const lines = rangeLines(text);
  const long = lines.length > 2 || lines.some((l) => l.length > LINE);
  const shown = (open || !long ? lines : lines.slice(0, 2)).map((line, k) => <span key={k}>{line}</span>);
  if (!long) return <td className="history-range mono">{shown}</td>;
  return (
    <td className="history-range mono">
      <button
        type="button"
        className={`history-range-toggle${open ? " open" : ""}`}
        aria-expanded={open}
        aria-label={open ? "Show less of this range" : "Show the whole range"}
        onClick={() => setOpen((v) => !v)}
      >
        {shown}
        <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true">
          <path d="M1.5 1.5 6 6l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </td>
  );
}

export default function HistoryTable({ dates, rows, latest }) {
  const [open, setOpen] = useState(null); // index of the row shown large
  const [showRange, setShowRange] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const dialog = useRef(null);
  const n = dates.length;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open != null && !d.open) {
      d.showModal();
      document.body.style.overflow = "hidden";
    }
    if (open == null && d.open) d.close();
  }, [open]);

  const head = useRef(null);
  const body = useRef(null);
  // The other strip follows; setting an equal value fires nothing, so no loop
  const follow = (from, to) => {
    if (to.current && to.current.scrollLeft !== from.current.scrollLeft) to.current.scrollLeft = from.current.scrollLeft;
  };
  const cols = [112, 92, ...dates.map(() => 64), 136];
  const tableWidth = { width: cols.reduce((a, b) => a + b, 0), minWidth: "100%" };
  const colgroup = (
    <colgroup>
      {cols.map((w, i) => (
        <col key={i} style={{ width: w }} />
      ))}
    </colgroup>
  );
  // hidden: the same headings kept in the real table for screen readers
  const headCells = (hidden) => {
    const t = (text) => (hidden ? <span className="sr-only">{text}</span> : text);
    return [
      <th scope="col" key="t" className="history-name">{t("Test")}</th>,
      <th scope="col" key="g">{t("Graph")}</th>,
      ...dates.map((d, i) => {
        const [dm, yr] = shortDate(d);
        return (
          <th scope="col" key={d} className="mono" style={i === 0 ? { color: "var(--ink)" } : null}>
            {hidden ? t(`${dm} ${yr}`) : <>{dm}<br />{yr}</>}
          </th>
        );
      }),
      <th scope="col" key="r">{t("Printed range")}</th>,
    ];
  };

  const go = (step) => setOpen((i) => (i + step + rows.length) % rows.length);
  const row = open != null ? rows[open] : null;

  return (
    <>
      {(() => {
        const out = rows.map((r, i) => (r.cells[0]?.out ? i : null)).filter((i) => i != null);
        return out.length ? (
          <p className="history-flag">
            Outside the printed range on {latest}:{" "}
            {out.map((i, k) => (
              <span key={i} style={{ whiteSpace: "nowrap" }}>
                <button type="button" onClick={() => setOpen(i)}>{rows[i].name}</button>
                {k < out.length - 1 && ", "}
              </span>
            ))}
          </p>
        ) : (
          <p className="history-flag quiet">Nothing outside the printed range on {latest}.</p>
        );
      })()}
      {/* One vertical scroll (the page). The table only slides sideways; its
          date row is a separate strip frozen at the top of the screen that
          follows the table's sideways position. Same column widths in both. */}
      <div className="history-frame">
        <div className="history-head" ref={head} aria-hidden="true" onScroll={() => follow(head, body)}>
          <table className="history-table" style={tableWidth}>
            {colgroup}
            <thead>
              <tr>{headCells(false)}</tr>
            </thead>
          </table>
        </div>
        <div className="history-scroll" ref={body} onScroll={() => follow(body, head)} tabIndex={0} aria-label="Checkup summary table, slides sideways">
          <table className="history-table" style={tableWidth}>
            {colgroup}
            <thead className="history-sr-head">
              <tr>{headCells(true)}</tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.name}>
                  <th scope="row" className="history-name">
                    {r.name}
                    {r.unit && <span className="history-unit mono">{r.unit}</span>}
                  </th>
                  <td>
                    <button type="button" className="history-spark" onClick={() => setOpen(i)} aria-label={`Bigger graph of ${r.name}`}>
                      <MiniChart row={r} n={n} />
                      {/* a quiet zoom mark in the graph's corner */}
                      <svg className="history-zoom" width="11" height="11" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                        <circle cx="10.5" cy="10.5" r="6.5" />
                        <path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6" />
                      </svg>
                    </button>
                  </td>
                  {r.cells.map((c, j) => (
                    <td
                      key={j}
                      className="mono history-value"
                      style={{ fontWeight: j === 0 ? 700 : 400, color: c?.out ? "var(--orange)" : c ? "var(--ink)" : "var(--muted)" }}
                    >
                      {c ? c.value : "—"}
                      {c?.other && <span className="history-unit">{c.other}</span>}
                      {c?.out && <span className="sr-only"> outside the printed range</span>}
                    </td>
                  ))}
                  <RangeCell text={r.range} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <dialog
        ref={dialog}
        className="history-dialog"
        aria-labelledby="history-dialog-title"
        onClose={() => {
          setOpen(null);
          document.body.style.overflow = "";
        }}
        onClick={(e) => e.target === dialog.current && setOpen(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") go(-1);
          if (e.key === "ArrowRight") go(1);
        }}
      >
        {row && (
          <div className="history-panel">
            <div className="history-panel-head">
              <div>
                <h2 id="history-dialog-title">{row.name}</h2>
                <p className="small">
                  {row.range ? <>Printed range <span className="mono">{row.range}</span> · </> : null}
                  {open + 1} of {rows.length}
                </p>
              </div>
              <button type="button" className="history-close" onClick={() => setOpen(null)} aria-label="Close">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <div className="history-toggles">
              {(row.low != null || row.high != null) && (
                <label>
                  <input type="checkbox" checked={showRange} onChange={(e) => setShowRange(e.target.checked)} /> Show printed range
                </label>
              )}
              <label>
                <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} /> Show values
              </label>
            </div>

            <div className="history-chart">
              <BigChart row={row} dates={dates} showRange={showRange} showLabels={showLabels} />
            </div>

            <ol className="history-strip" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
              {[...row.cells].reverse().map((c, i) => {
                const d = [...dates].reverse()[i];
                const latest = i === n - 1;
                return (
                  <li key={d} className={latest ? "latest" : ""}>
                    <span className="mono">
                      {shortDate(d)[0]}
                      <br />
                      {d.slice(0, 4)}
                    </span>
                    <strong className="mono" style={c?.out ? { color: latest ? "#f0b8a0" : "var(--orange)" } : null}>
                      {c ? c.value : "—"}
                    </strong>
                  </li>
                );
              })}
            </ol>

            <div className="history-nav">
              <button type="button" className="secondary-button" onClick={() => go(-1)}>← Previous</button>
              <button type="button" className="secondary-button" onClick={() => go(1)}>Next →</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
