"use client";

import { useEffect, useRef, useState } from "react";

// The history table opens slid to its right end (the newest reports).
// Older and Newer buttons move it one report at a time, so nobody has to
// know it can be swiped.
export default function HistoryScroll({ children }) {
  const ref = useRef(null);
  const [ends, setEnds] = useState({ left: false, right: true });
  const update = () => {
    const e = ref.current;
    if (e) setEnds({ left: e.scrollLeft <= 2, right: e.scrollLeft + e.clientWidth >= e.scrollWidth - 2 });
  };
  useEffect(() => {
    if (ref.current) ref.current.scrollLeft = ref.current.scrollWidth;
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  // One report column: the width of a date cell
  const move = (dir) => {
    const cell = ref.current?.querySelector("td:not(.history-graph)");
    ref.current?.scrollBy({ left: dir * (cell?.offsetWidth || 100), behavior: "smooth" });
  };
  return (
    <>
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <button className="secondary-button" style={{ flex: 1 }} onClick={() => move(-1)} disabled={ends.left}>
          ← Older reports
        </button>
        <button className="secondary-button" style={{ flex: 1 }} onClick={() => move(1)} disabled={ends.right}>
          Newer reports →
        </button>
      </div>
      <div ref={ref} className="history-scroll" onScroll={update}>
        {children}
      </div>
    </>
  );
}
