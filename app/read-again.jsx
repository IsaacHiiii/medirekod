"use client";

import { useEffect, useRef, useState } from "react";
import useUnsavedWarning from "./use-unsaved-warning";

// Read a saved report's pages again with the newest reading rules. The
// pages are read one by one through the same route as adding a report, then
// the new reading replaces the old one. Typed or added results are kept.
export default function ReadAgain({ id, pages }) {
  const [done, setDone] = useState(null); // pages read so far, while reading
  const [error, setError] = useState(null);
  const box = useRef(null);
  // While reading, the rest of the report can't be tapped: a confirm or a
  // delete now would be undone or break the new reading. The tab bar stays
  // (leaving asks first and keeps the report as it was).
  useEffect(() => {
    if (done == null) return;
    const others = [...(box.current?.closest(".page")?.children || [])].filter(
      (el) => !el.contains(box.current) && el.tagName !== "NAV"
    );
    for (const el of others) {
      el.inert = true;
      el.style.opacity = "0.45";
    }
    return () => {
      for (const el of others) {
        el.inert = false;
        el.style.opacity = "";
      }
    };
  }, [done == null]);
  const reloadSaved = useUnsavedWarning(
    done != null,
    "read-again",
    "This report is still being read again. Leave anyway? It stays as it was."
  );

  async function readPage(n) {
    const blob = await fetch(`/api/page/${id}/${n}`).then((r) => {
      if (!r.ok) throw new Error(`Page ${n} couldn't be opened.`);
      return r.blob();
    });
    const image = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(new Error(`Page ${n} couldn't be opened.`));
      fr.readAsDataURL(blob);
    });
    const res = await fetch("/api/read-one", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image }),
    }).then((r) => r.json());
    if (res.error) throw new Error(res.error);
    setDone((d) => d + 1);
    return res.json;
  }

  async function start() {
    if (!confirm(`Read this report's ${pages} page${pages === 1 ? "" : "s"} again with the app's newest reading rules? Values you typed or added stay as they are.`)) return;
    setError(null);
    setDone(0);
    try {
      const jsons = [];
      for (let n = 1; n <= pages; n += 3) {
        const batch = [];
        for (let k = n; k < n + 3 && k <= pages; k++) batch.push(readPage(k));
        jsons.push(...(await Promise.all(batch)));
      }
      const res = await fetch("/api/read-again", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, jsons }),
      }).then((r) => r.json());
      if (res.error) throw new Error(res.error);
      // drops the leave-warning first; a plain reload was blocked by it
      reloadSaved();
    } catch (err) {
      setDone(null);
      setError(`${err.message} The report was left as it was.`);
    }
  }

  return (
    <div ref={box} style={{ marginTop: 24 }}>
      {done == null ? (
        <button className="secondary-button" onClick={start}>
          Read this report again
        </button>
      ) : (
        <p role="status" className="strong-box" style={{ fontWeight: 700 }}>
          Reading page {Math.min(done + 1, pages)} of {pages}… About a minute a page. Please keep this screen open. The
          rest of the report can be used again when it&apos;s done.
        </p>
      )}
      {error && (
        <p role="alert" style={{ marginTop: 8, fontWeight: 700 }}>
          {error}
        </p>
      )}
    </div>
  );
}
