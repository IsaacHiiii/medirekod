"use client";

import { useEffect, useRef, useState } from "react";
import { filesToPageImages } from "@/lib/pages";

export default function AddReport() {
  const cameraInput = useRef(null);
  const fileInput = useRef(null);
  const [progress, setProgress] = useState(null); // { done, total } while reading
  const [facts, setFacts] = useState(null); // what has been found so far
  const [savedList, setSavedList] = useState(null); // [{ id, date, count }]
  const [skipped, setSkipped] = useState(null); // page numbers not saved
  const [dupes, setDupes] = useState(null); // { pending, res, rest, savedSoFar }
  const [nameCheck, setNameCheck] = useState(null); // { pending, res, rest, savedSoFar }
  const [error, setError] = useState(null);
  const [partialError, setPartialError] = useState(null); // failure after some saves
  const [stale, setStale] = useState(false); // save done but screen didn't move

  // Safety net: if the save request finished but the screen didn't move on
  // (a stale page after hot-reload), say so and offer a link after 6s.
  // shortcut: checks the saved count, not which report; good enough to
  // un-stick the screen, removed in stage 2's rebuild.
  useEffect(() => {
    if (!progress?.stage || progress.done < progress.total) return;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/read-page").then((r) => r.json());
        if (progress && !savedList && Array.isArray(res.reports) && res.reports.length > 0) {
          setStale(true);
        }
      } catch {}
    }, 6000);
    return () => clearTimeout(timer);
  }, [progress, savedList]);

  async function handleFiles(fileList) {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    const savedSoFar = []; // reports saved as we go
    const skippedSoFar = []; // pages with nothing on them
    try {
      const pages = await filesToPageImages(files);
      if (pages.length === 0) throw new Error("No pages found in those files.");

      setProgress({ done: 0, total: pages.length });
      setFacts(null);

      // Read one page at a time and SAVE each report as soon as its pages
      // complete (a new printed date starts a new report). A failure partway
      // only loses pages after the last saved report.
      const jsons = [];
      let groupStart = 0; // index where the current report's pages began
      let groupDate = null;

      async function saveCompletedGroup(endIndex, confirm) {
        const groupJsons = jsons.slice(groupStart, endIndex);
        const groupPages = pages.slice(groupStart, endIndex);
        const res = await fetchWithTimeout("/api/save-one", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsons: groupJsons, pages: groupPages, confirm }),
        });
        if (res.error) throw new Error(res.error);
        if (res.droppedPages?.length) skippedSoFar.push(...res.droppedPages);
        if (res.saved) savedSoFar.push(res.saved);
        return res;
      }

      // Read pages 3 at a time (the vision model takes ~15-20s a page; the
      // overlap is the only real speed-up available). Pages still merge and
      // save in order: each parallel batch completes before the next starts,
      // and the date-split/save logic runs inside that boundary.
      const PARALLEL = 3;
      for (let batchStart = 0; batchStart < pages.length; batchStart += PARALLEL) {
        const batchEnd = Math.min(batchStart + PARALLEL, pages.length);
        setProgress((p) => ({ ...p, stage: "reading" }));
        const responses = await Promise.all(
          pages.slice(batchStart, batchEnd).map((image) =>
            fetchWithTimeout("/api/read-one", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ image }),
            })
          )
        );
        const firstError = responses.find((r) => r.error);
        if (firstError) throw new Error(firstError.error);

        for (let i = batchStart; i < batchEnd; i++) {
          const res = responses[i - batchStart];
          jsons.push(res.json);
          setProgress({ done: i + 1, total: pages.length });

          // Live facts from the pages read so far (design 4b-reading). The
          // facts track the report currently being read.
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
                savedCount: prev?.savedCount || 0,
              };
            }
            return {
              ...prev,
              type: prev.type || pageReport.type || null,
              provider: prev.provider || pageReport.provider || null,
              results: prev.results + (res.json.results?.length || 0),
            };
          });

          // A new printed date means the previous report's pages are
          // complete: save them now. Pages with no date continue the
          // current report.
          const pageDate = pageReport.date ?? null;
          const isNewDate =
            jsons.length > 1 &&
            pageDate !== null &&
            pageDate !== groupDate &&
            groupDate !== null;

          if (isNewDate) {
            setProgress((p) => ({ ...p, stage: "saving" }));
            const saveRes = await saveCompletedGroup(i);
            setProgress((p) => ({ ...p, stage: "reading" }));
            if (saveRes.nameCheck || saveRes.duplicate) {
              setNameCheck({
                pending: { jsons: jsons.slice(0, i), pages: pages.slice(0, i) },
                rest: { jsons: [], pages: pages.slice(i) },
                res: saveRes,
                i,
                savedSoFar,
              });
              setProgress(null);
              return;
            }
            setFacts((prev) => (prev ? { ...prev, savedCount: savedSoFar.length } : prev));
            groupStart = i;
            groupDate = pageDate;
          } else if (jsons.length === 1) {
            groupDate = pageDate;
          }
        }
      }

      // Save the final group
      setProgress((p) => ({ ...p, stage: "saving" }));
      const finalRes = await saveCompletedGroup(jsons.length);
      setProgress(null);
      if (finalRes.nameCheck || finalRes.duplicate) {
        setNameCheck({
          pending: { jsons, pages },
          rest: null,
          res: finalRes,
          i: jsons.length,
          savedSoFar,
        });
        return;
      }
      setSavedList(savedSoFar.length > 0 ? savedSoFar : null);
      setSkipped(skippedSoFar.length > 0 ? [skippedSoFar] : null);
      setFacts(null);
    } catch (err) {
      setProgress(null);
      setFacts(null);
      // What was already saved stays saved — say so plainly
      setSavedList(savedSoFar.length > 0 ? savedSoFar : null);
      setSkipped(skippedSoFar.length > 0 ? [skippedSoFar] : null);
      setPartialError({
        message: err.message,
        savedCount: savedSoFar.length,
      });
    }
  }

  function reset() {
    setProgress(null);
    setFacts(null);
    setSavedList(null);
    setSkipped(null);
    setDupes(null);
    setNameCheck(null);
    setError(null);
    setPartialError(null);
  }

  // After the person answers a name-check or duplicate question mid-pile,
  // save the pending group with confirmation. Earlier reports were already
  // saved; the rest of the pile was never read, so they re-add the pages.
  async function resolvePending(confirm) {
    const { pending, res } = nameCheck || dupes;
    const savedSoFar = (nameCheck || dupes).savedSoFar || [];
    const wasNameCheck = Boolean(nameCheck);
    setNameCheck(null);
    setDupes(null);
    if (!confirm) {
      setSavedList(savedSoFar.length > 0 ? savedSoFar : null);
      return;
    }
    const saveRes = await fetchWithTimeout("/api/save-one", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsons: pending.jsons,
        pages: pending.pages,
        confirm,
      }),
    });
    if (saveRes.error) {
      setError(saveRes.error);
      return;
    }
    if (saveRes.saved) savedSoFar.push(saveRes.saved);
    setSavedList(savedSoFar.length > 0 ? savedSoFar : null);
  }

  if (progress) {
    const pct = Math.round((progress.done / progress.total) * 100);
    // Reading state is modal: nothing to click, nowhere to navigate, so a
    // mid-read tap can't interrupt the save.
    return (
      <div className="page">
        <h1 style={{ fontSize: 26 }}>Reading your report…</h1>

        <div className="reading-section">
          <div className="mono" style={{ fontSize: 22, fontWeight: 700 }}>
            {progress.stage === "saving" ? (
              "Saving your reports…"
            ) : (
              <>
                Page{" "}
                <span className="page-count" key={progress.done}>
                  {progress.done}
                </span>{" "}
                of {progress.total}
              </>
            )}
          </div>
          <div
            className="progress-track"
            style={{ marginTop: 12, height: 10 }}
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
          <p className="small" style={{ marginTop: 10 }}>
            About a minute a page. Keep the pages in order — the app splits the
            pile into reports by the dates printed on them.
          </p>
        </div>

        <h2>What the pages say so far</h2>
        {facts ? (
          <div className="rows">
            <FactRow
              label="Reports found in this pile"
              value={facts.reportsFound > 0 ? `${facts.reportsFound} so far` : null}
            />
            <FactRow
              label="Saved already"
              value={facts.savedCount > 0 ? `${facts.savedCount} report${facts.savedCount === 1 ? "" : "s"}` : null}
            />
            <FactRow label="Now reading" value={facts.type} />
            <FactRow label="Date" value={facts.date} />
            <FactRow label="From" value={facts.provider} />
            <FactRow
              label="Results found"
              value={facts.results > 0 ? `${facts.results} so far` : null}
            />
          </div>
        ) : (
          <p className="small">Still looking…</p>
        )}

        <WaitingFact done={progress.done} total={progress.total} />

        {stale && (
          <div className="box" style={{ marginTop: 16 }}>
            <strong>Your reports were saved.</strong>
            <p className="small" style={{ marginTop: 4 }}>
              This screen didn&apos;t move on by itself.{" "}
              <a href="/">Go to My reports →</a>
            </p>
          </div>
        )}
      </div>
    );
  }

  if (nameCheck) {
    const { names, idName } = nameCheck.res.nameCheck;
    const savedCount = nameCheck.savedSoFar?.length || 0;
    // The spellings differ only slightly (a typo or a lab variation) —
    // say so, and show exactly which word differs, so the person can check
    // the paper in seconds. The app never decides; the person always answers.
    const nearMiss = names.length === 2 && spellingsNear(names[0].name, names[1].name);
    return (
      <div className="page">
        <div className="top-bar">
          <a href="/">← My reports</a>
        </div>
        <h1 style={{ fontSize: 26 }}>
          {nearMiss ? "Two spellings of the name" : "Two different names on these pages"}
        </h1>
        <div className="strong-box" style={{ marginTop: 16 }}>
          <p>
            {nearMiss
              ? "The pages print the patient's name with slightly different spellings:"
              : "The pages you added print more than one patient name:"}
          </p>
          {names.map((n) => (
            <p key={n.name} style={{ marginTop: 8 }}>
              <strong>{n.name}</strong>
              <br />
              <span className="small">
                printed on {n.pages.length === 1 ? `page ${n.pages[0]}` : `pages ${n.pages.join(", ")}`}
              </span>
            </p>
          ))}
          {nearMiss && (
            <p className="small" style={{ marginTop: 8 }}>
              Check the papers: if both spellings are really printed (labs do
              spell names differently), it&apos;s the same person — save them.
              If one is a misread, don&apos;t save this report; add that page
              again as a clearer photo.
            </p>
          )}
          {idName && (
            <p className="small" style={{ marginTop: 8 }}>
              My ID says: {idName}
            </p>
          )}
          <p className="small" style={{ marginTop: 8 }}>
            A report that belongs to someone else would mix their results into
            these graphs.
          </p>
        </div>
        {savedCount > 0 && (
          <p className="small" style={{ marginTop: 8 }}>
            {savedCount} earlier report{savedCount === 1 ? " was" : "s were"} already saved.
            The unread pages after this report weren&apos;t added — add them
            again after you&apos;ve checked.
          </p>
        )}
        <div style={{ marginTop: 24, display: "grid", gap: 12 }}>
          <button
            className="primary-button"
            onClick={() => resolvePending(true)}
          >
            This report is his too — save it
          </button>
          <button
            className="secondary-button"
            onClick={() => resolvePending(false)}
          >
            Don&apos;t save it — I&apos;ll check the pages
          </button>
        </div>
        <p className="footer-note">
          This app keeps your reports in one place. It doesn&apos;t give medical
          advice.
        </p>
      </div>
    );
  }

  if (dupes) {
    const d = dupes.res.duplicate;
    const savedCount = dupes.savedSoFar?.length || 0;
    return (
      <div className="page">
        <div className="top-bar">
          <a href="/">← My reports</a>
        </div>
        <h1 style={{ fontSize: 26 }}>You already saved this report</h1>
        <div className="strong-box" style={{ marginTop: 16 }}>
          <p>
            A report from <strong>{d.provider || "the same provider"}</strong>
            , dated <strong>{d.date || "the same date"}</strong>, with{" "}
            {d.count} results, is already in your reports.
          </p>
          <p className="small" style={{ marginTop: 8 }}>
            Saving the same report twice puts every number twice in your tests
            and graphs.
          </p>
        </div>
        {savedCount > 0 && (
          <p className="small" style={{ marginTop: 8 }}>
            {savedCount} earlier report{savedCount === 1 ? " was" : "s were"} saved from this
            pile. The unread pages after the duplicate weren&apos;t added — add
            them again if you want them.
          </p>
        )}
        <div style={{ marginTop: 24, display: "grid", gap: 12 }}>
          <button className="primary-button" onClick={() => resolvePending(false)}>
            Don&apos;t save it again
          </button>
          <button className="secondary-button" onClick={() => resolvePending(true)}>
            Save it anyway
          </button>
        </div>
        <p className="footer-note">
          This app keeps your reports in one place. It doesn&apos;t give medical
          advice.
        </p>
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
        {partialError ? (
          <>
            <p style={{ marginTop: 16 }}>
              {partialError.savedCount > 0
                ? `${partialError.savedCount} report${partialError.savedCount === 1 ? " was" : "s were"} saved before the problem. Everything saved stays saved.`
                : "Nothing was saved."}
            </p>
            <div className="box" style={{ marginTop: 12, borderColor: "var(--orange)" }}>
              <strong>The reading stopped</strong>
              <p className="small" style={{ marginTop: 4 }}>
                {partialError.message}
              </p>
              <p className="small" style={{ marginTop: 4 }}>
                Add the pages that weren&apos;t read yet, starting from where it
                stopped.
              </p>
            </div>
          </>
        ) : savedList.length === 1 ? (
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
        {skipped && skipped.length > 0 && (
          <div
            className="box"
            style={{ marginTop: 16, borderColor: "var(--band-edge)" }}
          >
            <strong>Some pages were not saved</strong>
            <p className="small" style={{ marginTop: 4 }}>
              No results or report lines were found on{" "}
              {skipped
                .map((pages) =>
                  pages.length === 1
                    ? `page ${pages[0]}`
                    : `pages ${pages.join(", ")}`
                )
                .join(" and ")}
              . If they were medical reports, add them again as clearer
              photos.
            </p>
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
    <div className="row" style={{ paddingTop: 12, paddingBottom: 12 }}>
      <span className="small">
        {value ? `✓ ${label}` : label}
      </span>
      {value ? (
        <div
          className="fact-pop"
          key={value}
          style={{ fontWeight: 700, fontSize: 18, marginTop: 3, lineHeight: 1.35 }}
        >
          {value}
        </div>
      ) : (
        <div className="small" style={{ marginTop: 3 }}>
          Still looking…
        </div>
      )}
    </div>
  );
}

// Short plain lines to read while waiting. One per page, rotating; tapping
// shows the next. Health facts stay neutral trivia: no advice, ever.
const WAITING_FACTS = [
  "Every number the app finds stays one tap away from the page it came from.",
  "Reports from different years become separate entries in My reports.",
  "The app copies values exactly as printed — it never rounds or interprets.",
  "Doctors ask for trends first: one number matters less than how it moved.",
  "A decade of check-ups in one place fits in a pocket, not a folder.",
  "Blurry page? The app will ask you to check that number yourself.",
  "Old reports and new ones join the same graph when the test is the same.",
  "This app never says what results mean — that's your doctor's job.",
  "Your heart beats about 100,000 times a day — roughly 2.5 billion beats in a lifetime.",
  "An adult has about 5 litres of blood, and it travels 19,000 km a day through the body.",
  "Red blood cells last about 4 months, so your blood is rebuilt many times a year.",
  "Your body has about 600 muscles and 206 bones — babies are born with around 270.",
  "The liver is the only human organ that can regrow most of itself.",
  "Fingernails grow about 3.5 cm a year — about twice as fast as toenails.",
  "Your kidneys filter your whole blood supply about 40 times a day.",
  "Bones are about 4 times stronger than concrete, gram for gram.",
];

function WaitingFact({ done, total }) {
  const [extra, setExtra] = useState(0);
  const base = Math.max(done - 1, 0);
  const fact = WAITING_FACTS[(base + extra) % WAITING_FACTS.length];
  return (
    <div
      className="waiting-fact"
      key={done + extra}
      role="button"
      onClick={() => setExtra((n) => n + 1)}
      aria-label="Show another line"
    >
      <span className="small" style={{ fontWeight: 700 }}>
        While you wait <span style={{ fontWeight: 400 }}>— tap for another</span>
      </span>
      <p style={{ marginTop: 2 }}>{fact}</p>
    </div>
  );
}

// fetch + JSON with a timeout, so a lost server or a stuck request surfaces
// as a readable error instead of a screen that hangs forever.
// Two names that differ only by a small typo (or swapped letters) — used
// only to word the question helpfully. Never decides anything: the ask
// screen shows both spellings either way.
function spellingsNear(a, b) {
  const wa = String(a).toUpperCase().split(/\s+/);
  const wb = String(b).toUpperCase().split(/\s+/);
  if (wa.length !== wb.length) return false;
  let diffs = 0;
  for (let i = 0; i < wa.length; i++) {
    if (wa[i] === wb[i]) continue;
    diffs++;
    const d = editDistance(wa[i], wb[i]);
    // Short words: one misread letter or a transposition (KOW→KOU,
    // SIEN→SEIN) is near; two letters apart (HII vs LIM) is different.
    // Longer words get more tolerance.
    if (wa[i].length <= 4 && d > 1 && !isTransposition(wa[i], wb[i])) return false;
    if (wa[i].length > 4 && d > 2) return false;
  }
  return diffs <= 1;
}

function editDistance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [
    i,
    ...Array(b.length).fill(0),
  ]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

// Two letters swapped next to each other (SIEN ↔ SEIN)
function isTransposition(a, b) {
  if (a.length !== b.length) return false;
  const diffs = [];
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) diffs.push(i);
    if (diffs.length > 2) return false;
  }
  if (diffs.length !== 2) return false;
  const [i, j] = diffs;
  return j === i + 1 && a[i] === b[j] && a[j] === b[i];
}

async function fetchWithTimeout(url, options, timeoutMs = 120000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return await res.json();
  } catch (err) {
    if (err.name === "AbortError") {
      return { error: "The app stopped responding. Try again, or add fewer pages at once." };
    }
    return { error: "Could not reach the app. Is it still running?" };
  } finally {
    clearTimeout(timer);
  }
}
