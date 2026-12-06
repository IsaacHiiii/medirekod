"use client";

import { useRef, useState } from "react";
import { filesToPageImages } from "@/lib/pages";

export default function AddReport() {
  const cameraInput = useRef(null);
  const fileInput = useRef(null);
  const [progress, setProgress] = useState(null); // { done, total } while reading
  const [facts, setFacts] = useState(null); // what has been found so far
  const [savedList, setSavedList] = useState(null); // [{ id, date, count }]
  const [error, setError] = useState(null);

  async function handleFiles(fileList) {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    try {
      const pages = await filesToPageImages(files);
      if (pages.length === 0) throw new Error("No pages found in those files.");

      setProgress({ done: 0, total: pages.length });
      setFacts(null);

      // Read one page at a time so the person can see real progress,
      // and one bad page stops everything before anything is saved.
      const jsons = [];
      for (let i = 0; i < pages.length; i++) {
        const res = await fetch("/api/read-one", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: pages[i] }),
        }).then((r) => r.json());
        if (res.error) throw new Error(res.error);
        jsons.push(res.json);
        setProgress({ done: i + 1, total: pages.length });

        // Live facts from the pages read so far (design 4b-reading). The
        // facts track the report currently being read: when a new printed
        // date appears (the pile moves to the next report), What it is /
        // Date / From switch to it, mirroring the date-split that saves
        // each report separately.
        const pageReport = res.json.report || {};
        setFacts((prev) => {
          const pageDate = pageReport.date ?? null;
          const reportChanged =
            prev === null || (pageDate !== null && pageDate !== prev.dateKey);
          if (reportChanged) {
            return {
              dateKey: pageDate,
              type: pageReport.type || null,
              date: pageReport.date_as_printed || pageDate,
              provider: pageReport.provider || null,
              reportsFound: (prev?.reportsFound || 0) + 1,
              results: prev?.results || 0,
            };
          }
          return {
            ...prev,
            type: prev.type || pageReport.type || null,
            provider: prev.provider || pageReport.provider || null,
            results: prev.results + (res.json.results?.length || 0),
          };
        });
      }

      // Split by printed date, merge and save each report
      const { saved } = await fetch("/api/save-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pages, jsons }),
      }).then((r) => r.json());
      if (saved?.error) throw new Error(saved.error);
      setSavedList(saved || []);
    } catch (err) {
      setProgress(null);
      setError(err.message);
    }
  }

  function reset() {
    setProgress(null);
    setFacts(null);
    setSavedList(null);
    setError(null);
  }

  if (progress) {
    const pct = Math.round((progress.done / progress.total) * 100);
    return (
      <div className="page">
        <div className="top-bar">
          <a href="/add">← My reports</a>
          <span className="small" role="button">Start again</span>
        </div>
        <h1>
          Reading page{" "}
          <span className="page-count mono" key={progress.done}>
            {progress.done}
          </span>{" "}
          of {progress.total}
        </h1>
        <div
          className="progress-track"
          style={{
            marginTop: 24,
            height: 14,
            background: "var(--sheet)",
            border: "1px solid var(--border)",
            borderRadius: 6,
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: "100%",
              background: "var(--blue)",
              borderRadius: 5,
              transition: "width 400ms cubic-bezier(0.23, 1, 0.32, 1)",
            }}
          />
          <div className="progress-sheen" />
        </div>
        <p className="small" style={{ marginTop: 12 }}>
          This takes about a minute for each page. Pages are grouped into
          reports by the date printed on them.
        </p>

        {facts && (
          <div className="rows" style={{ marginTop: 24 }}>
            <FactRow
              label="Reports found in this pile"
              value={facts.reportsFound > 0 ? `${facts.reportsFound} so far` : null}
            />
            <FactRow label="Now reading" value={facts.type} />
            <FactRow label="Date" value={facts.date} />
            <FactRow label="From" value={facts.provider} />
            <FactRow
              label="Results found"
              value={facts.results > 0 ? `${facts.results} so far` : null}
            />
          </div>
        )}
      </div>
    );
  }

  if (savedList) {
    return (
      <div className="page">
        <div className="top-bar">
          <a href="/">← My reports</a>
        </div>
        <h1>✓ Saved</h1>
        {savedList.length === 1 ? (
          <p style={{ marginTop: 16 }}>
            {savedList[0].count} results were added to your reports.
          </p>
        ) : (
          <p style={{ marginTop: 16 }}>
            {savedList.length} reports were found and saved, one for each
            date:
          </p>
        )}
        {savedList.length > 1 && (
          <div className="rows" style={{ marginTop: 16 }}>
            {savedList.map((s) => (
              <div className="row" key={s.id}>
                <strong>{s.date || "No date found"}</strong>
                <div className="small">{s.count} results</div>
              </div>
            ))}
          </div>
        )}
        <div style={{ marginTop: 32, display: "grid", gap: 12 }}>
          <a className="primary-button" href="/">
            See my saved reports
          </a>
          <button className="secondary-button" onClick={reset}>
            Add another report
          </button>
        </div>
        <p className="footer-note">
          This app keeps your reports in one place. It doesn&apos;t give medical
          advice.
        </p>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="top-bar">
        <a href="/">← My reports</a>
      </div>
      <h1>Add a report</h1>
      <p style={{ marginTop: 16 }}>
        Blood tests, check-ups, X-rays, scans, letters from specialists,
        hospital discharge papers. Any of them.
      </p>
      <p style={{ marginTop: 8 }}>
        You won&apos;t need to type. The app reads the pages for you.
      </p>

      <div style={{ marginTop: 32, display: "grid", gap: 12 }}>
        <button
          className="primary-button"
          onClick={() => cameraInput.current.click()}
        >
          Take photos of the pages
        </button>
        <button
          className="secondary-button"
          onClick={() => fileInput.current.click()}
        >
          Choose a PDF or photos
        </button>
      </div>
      <p className="small" style={{ marginTop: 16 }}>
        Add every page, even ones that look empty. If the pile has reports from
        different years, the app splits them by the date printed on each page.
      </p>

      {/* capture="environment" opens the back camera on a phone */}
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        hidden
        onChange={(e) => handleFiles(e.target.files)}
      />
      <input
        ref={fileInput}
        type="file"
        accept="application/pdf,image/*"
        multiple
        hidden
        onChange={(e) => handleFiles(e.target.files)}
      />

      {error && (
        <p className="small" style={{ marginTop: 16, color: "var(--orange)" }}>
          Something went wrong: {error}
        </p>
      )}

      <p className="footer-note">
        This app keeps your reports in one place. It doesn&apos;t give medical
        advice.
      </p>
    </div>
  );
}

function FactRow({ label, value }) {
  return (
    <div className="row">
      <span className="small">{label}</span>
      {value ? (
        <div
          className="fact-pop"
          key={value}
          style={{ fontWeight: 700, marginTop: 2 }}
        >
          ✓ {value}
        </div>
      ) : (
        <div className="small" style={{ marginTop: 2 }}>
          Still looking…
        </div>
      )}
    </div>
  );
}
