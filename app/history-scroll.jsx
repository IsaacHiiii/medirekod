"use client";

import { useEffect, useRef } from "react";

// The history table opens slid to its right end: the newest reports.
export default function HistoryScroll({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollLeft = ref.current.scrollWidth;
  }, []);
  return (
    <div ref={ref} className="history-scroll">
      {children}
    </div>
  );
}
