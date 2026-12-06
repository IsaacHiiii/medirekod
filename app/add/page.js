"use client";

import { useRef, useState } from "react";
import { filesToPageImages } from "@/lib/pages";

export default function AddReport() {
  const cameraInput = useRef(null);
  const fileInput = useRef(null);
  const [status, setStatus] = useState(null); // { error } | { reading } | { report } | saved

  async function handleFiles(fileList) {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    try {
      setStatus({ reading: true });
      const pages = await filesToPageImages(files);
      if (pages.length === 0) throw new Error("No pages found in those files.");

      // Read every page on the server, one at a time, saving as we go
      // so a long report can't lose everything if the laptop sleeps.
      const report = await fetch("/api/read-page", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pages, save: true }),
      }).then((res) => res.json());

      if (report.error) throw new Error(report.error);
      setStatus({ report });
    } catch (error) {
      setStatus({ error: error.message });
    }
  }

  if (status?.reading) {
    return (
      <div className="page">
        <div className="top-bar">
          <a href="/add">← My reports</a>
        </div>
        <h1>Reading your report…</h1>
        <p className="small" style={{ marginTop: 12 }}>
          This takes about a minute for each page.
        </p>
      </div>
    );
  }

  if (status?.report) {
    const { report } = status;
    return <CheckScreen report={report} />;
  }

  return (
    <div className="page">
      <h1>Add a report</h1>
      <p style={{ marginTop: 16 }}>
        Blood tests, check-ups, X-rays, scans, letters from specialists,
        hospital discharge papers. Any of them.
      </p>
      <p style={{ marginTop: 8 }}>You won&apos;t need to type. The app reads the pages for you.</p>

      <div style={{ marginTop: 32, display: "grid", gap: 12 }}>
        <button className="primary-button" onClick={() => cameraInput.current.click()}>
          Take photos of the pages
        </button>
        <button className="secondary-button" onClick={() => fileInput.current.click()}>
          Choose a PDF or photos
        </button>
      </div>
      <p className="small" style={{ marginTop: 16 }}>
        Add every page, even ones that look empty.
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

      {status?.error && (
        <p className="small" style={{ marginTop: 16, color: "var(--orange)" }}>
          Something went wrong: {status.error}
        </p>
      )}

      <p className="footer-note">
        This app keeps your reports in one place. It doesn&apos;t give medical
        advice.
      </p>
    </div>
  );
}

function CheckScreen({ report }) {
  const [checking, setChecking] = useState(0);

  const unsure = (report.results || []).filter((r) => !r.confident);
  const current = unsure[checking];

  function keep() {
    setChecking((i) => i + 1);
  }

  async function change(value) {
    await fetch("/api/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: report.id, resultIndex: current.index, value }),
    });
    keep();
  }

  if (!current) {
    return (
      <div className="page">
        <div className="top-bar">
          <a href="/add">← My reports</a>
        </div>
        <h1>✓ Saved</h1>
        <p style={{ marginTop: 16 }}>
          {(report.results || []).length} results were added from{" "}
          {report.report?.title || "your report"}.
        </p>
        <div style={{ marginTop: 32, display: "grid", gap: 12 }}>
          <a className="primary-button" href={`/report/${report.id}`}>
            See what was read
          </a>
          <a className="secondary-button" href="/add">
            Add another report
          </a>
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
        <a href="/add">← My reports</a>
        <span className="small">Start again</span>
      </div>

      <div className="strong-box">
        <h2 style={{ marginTop: 0 }}>Please check one number</h2>
        <p className="mono" style={{ marginTop: 8, fontSize: 22 }}>
          {current.name_as_printed} {current.value_as_printed}{" "}
          {current.unit_as_printed || ""} {current.range_as_printed || ""}
        </p>
        <p style={{ marginTop: 8 }}>
          Read from page {current.page}. Does your page say the same?
        </p>
        <div style={{ marginTop: 16, display: "flex", gap: 12 }}>
          <button className="primary-button" style={{ minHeight: 52 }} onClick={keep}>
            Yes, it&apos;s right
          </button>
          <ChangeButton onChange={change} />
        </div>
      </div>

      <p className="footer-note">
        Nothing is reworded. Everything is copied as printed.
      </p>
    </div>
  );
}

function ChangeButton({ onChange }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");

  if (!editing) {
    return (
      <button className="secondary-button" onClick={() => setEditing(true)}>
        No, change it
      </button>
    );
  }
  return (
    <form
      className="box"
      style={{ display: "flex", gap: 8, alignItems: "center" }}
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onChange(value.trim());
      }}
    >
      <input
        className="mono"
        style={{ fontSize: 22, padding: "8px", width: "100%" }}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Type what the page says"
        autoFocus
      />
      <button className="primary-button" style={{ minHeight: 52, width: "auto", padding: "0 16px" }}>
        Save
      </button>
    </form>
  );
}
