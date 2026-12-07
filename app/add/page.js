"use client";

import { useEffect, useRef, useState } from "react";
import { filesToPageImages } from "@/lib/pages";
import { uploadPages } from "@/lib/supabase-browser";
import { formatDate } from "@/lib/units";
import { sameVisit } from "@/lib/merge";
import { rememberPages, rememberFrom, forgetUpload, unfinishedPages } from "@/lib/unfinished-upload";
import useUnsavedWarning from "../use-unsaved-warning";

export default function AddReport() {
  const cameraInput = useRef(null);
  const fileInput = useRef(null);
  // Mutable loop position for the resume path (refs survive across renders)
  const groupStartRef = useRef(0);
  const groupDateRef = useRef(null);
  // Name spelling pairs the person already answered "his too" this upload:
  // never ask the same question twice in one pile (session memory only —
  // a fresh upload asks again).
  const answeredNamesRef = useRef([]);
  // Duplicate reports declined this upload: their signature (provider +
  // date + count) is remembered so identical re-added reports don't re-ask.
  const declinedDupesRef = useRef([]);
  const [progress, setProgress] = useState(null); // { done, total } while reading
  const [converting, setConverting] = useState(false); // PDF → page images
  const [convertingLabel, setConvertingLabel] = useState("Preparing pages…");
  const [facts, setFacts] = useState(null); // what has been found so far
  const [savedList, setSavedList] = useState(null); // [{ id, date, count }]
  const [skipped, setSkipped] = useState(null); // [[{ page, image }]] pages not saved
  const [dupes, setDupes] = useState(null); // { pending, res, rest, savedSoFar }
  const [nameCheck, setNameCheck] = useState(null); // { pending, res, rest, savedSoFar }
  const [pauseState, setPauseState] = useState(null); // mid-pile question + context to resume
  const [declined, setDeclined] = useState(null); // reports the person chose not to save yet
  const [error, setError] = useState(null);
  // Phone cameras take one photo at a time: collect a report's pages here,
  // then read them together, so they are saved as one report
  const [shots, setShots] = useState([]);
  const [partialError, setPartialError] = useState(null); // failure after some saves
  const [stale, setStale] = useState(false); // save done but screen didn't move
  const [leftover, setLeftover] = useState(null); // pages of an upload that didn't finish

  // While reading or asking, leaving (refresh, close, Back, a link) asks first
  useUnsavedWarning(
    Boolean(converting || progress || pauseState),
    "upload",
    "Your reports are still being read. Leave anyway? You can continue later from Add a report."
  );
  // On the start screen, or after the reading stopped: offer the unsaved pages
  const offerLeftover = !converting && !progress && !pauseState && (!(savedList || skipped) || partialError);
  useEffect(() => {
    if (offerLeftover) unfinishedPages().then(setLeftover);
  }, [offerLeftover]);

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

  // fileList from the picker, or readyPages to continue an upload that stopped
  async function handleFiles(fileList, readyPages) {
    const files = Array.from(fileList || []);
    if (files.length === 0 && !readyPages) return;
    const savedSoFar = []; // reports saved as we go
    const skippedSoFar = []; // pages with nothing on them
    // Lock the screen from the moment files are picked: PDF conversion can
    // take seconds, and navigating away during it silently kills the upload.
    const hasPdf = files.some((f) => f.type === "application/pdf");
    setConvertingLabel(
      hasPdf ? "Converting your PDF to page images…" : "Preparing pages…"
    );
    setConverting(true);
    try {
      const pages = readyPages || (await filesToPageImages(files));
      if (pages.length === 0) throw new Error("No pages found in those files.");
      await rememberPages(pages);

      setConverting(false);
      setProgress({ done: 0, total: pages.length });
      setFacts(null);

      // Read one page at a time and SAVE each report as soon as its pages
      // complete (a new printed date starts a new report). A failure partway
      // only loses pages after the last saved report.
      const jsons = [];
      // Track where the read stands, so a failure can say exactly where to
      // resume instead of a generic "somewhere in the pile".
      let lastRead = { page: 0, date: null, provider: null };
      let groupStart = 0; // index where the current report's pages began
      let groupDate = null;

      // Read pages 3 at a time (the vision model takes ~15-20s a page; the
      // overlap is the only real speed-up available). Pages still merge and
      // save in order: each parallel batch completes before the next starts,
      // and the date-split/save logic runs inside that boundary.
      // An ask (name check / duplicate) PAUSES here: the answer resumes the
      // loop from the same batch, so no page is ever read twice.
      const PARALLEL = 3;
      let pause = null; // { kind, res, resumeFrom, resumeIndex, pendingGroup }

      async function readLoop(fromIndex) {
        for (let batchStart = fromIndex; batchStart < pages.length; batchStart += PARALLEL) {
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
            const pr = res.json.report || {};
            lastRead = {
              page: i + 1,
              date: pr.date_as_printed || pr.date || lastRead.date,
              provider: pr.provider || lastRead.provider,
            };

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
              groupDate !== null &&
              // a lab prints collected/printed dates a day apart: same report
              !sameVisit(pageDate, groupDate, "", "");

            if (isNewDate) {
              setProgress((p) => ({ ...p, stage: "saving" }));
              const groupJsons = jsons.slice(groupStart, i);
              const groupPages = pages.slice(groupStart, i);
              const saveRes = await saveGroup(groupJsons, groupPages);
              if (saveRes.nameCheck || saveRes.duplicate) {
                // Pause: keep the rest of the pile (pages + this run's
                // state) so the answer resumes from page i. Page i is read
                // again on resume, so drop its reading now: jsons[n] must
                // always be page n, or results point at the wrong page.
                jsons.length = i;
                return {
                  kind: saveRes.nameCheck ? "nameCheck" : "duplicate",
                  res: saveRes,
                  resumeFrom: { groupStart: i, groupDate: pageDate },
                  resumeIndex: i,
                  pausedStart: groupStart, // where the questioned report began
                };
              }
              savedSoFar.push(...(saveRes.saved ? [saveRes.saved] : []));
              setFacts((prev) => (prev ? { ...prev, savedCount: savedSoFar.length } : prev));
              groupStart = i;
              groupDate = pageDate;
              rememberFrom(i);
            } else if (jsons.length === 1) {
              groupDate = pageDate;
            }
          }
        }
        return null; // finished
      }

      // saveGroup: save one completed report's pages/readings
      async function saveGroup(groupJsons, groupPages, confirm) {
        const res = await fetchWithTimeout("/api/save-one", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsons: groupJsons,
            pages: await uploadPages(groupPages),
            confirm,
            answeredNames: answeredNamesRef.current,
            declinedDupes: declinedDupesRef.current,
          }),
        });
        if (res.error) throw new Error(res.error);
        skippedSoFar.push(...droppedFrom(res, groupPages, pages));
        return res;
      }

      pause = await readLoop(0);

      if (!pause) {
        // Save the final group
        setProgress((p) => ({ ...p, stage: "saving" }));
        const groupJsons = jsons.slice(groupStart);
        const groupPages = pages.slice(groupStart);
        const finalRes = await saveGroup(groupJsons, groupPages);
        setProgress(null);
        if (finalRes.nameCheck || finalRes.duplicate) {
          pause = {
            kind: finalRes.nameCheck ? "nameCheck" : "duplicate",
            res: finalRes,
            resumeFrom: null, // pile is finished; only this report is pending
            resumeIndex: null,
            pendingGroup: { groupJsons, groupPages },
          };
        } else {
          savedSoFar.push(...(finalRes.saved ? [finalRes.saved] : []));
          forgetUpload();
          setSavedList(savedSoFar.length > 0 ? savedSoFar : null);
          setSkipped(skippedSoFar.length > 0 ? [skippedSoFar] : null);
          setFacts(null);
        }
      }

      if (pause) {
        // Sync refs so the resume path continues from the right position
        groupStartRef.current = pause.resumeFrom
          ? pause.resumeFrom.groupStart
          : groupStart;
        groupDateRef.current = pause.resumeFrom
          ? pause.resumeFrom.groupDate
          : groupDate;
        setPauseState({
          kind: pause.kind,
          res: pause.res,
          // Everything the resume needs: the unread pages, the loop
          // variables, and what's already saved.
          context: {
            pages,
            jsons,
            // The questioned report's own pages, for "save it" or "check later"
            groupStart: pause.resumeFrom ? pause.pausedStart : groupStart,
            groupDate: pause.resumeFrom ? pause.resumeFrom.groupDate : groupDate,
            resumeIndex: pause.resumeIndex,
            pendingGroup: pause.pendingGroup || null,
            savedSoFar,
            skippedSoFar,
          },
        });
        setProgress(null);
      }
    } catch (err) {
      setConverting(false);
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

  function continueUpload() {
    const pages = leftover;
    reset();
    setLeftover(null);
    handleFiles(null, pages);
  }

  function startFresh() {
    forgetUpload();
    setLeftover(null);
  }

  function reset() {
    setProgress(null);
    setConverting(false);
    setFacts(null);
    setSavedList(null);
    setSkipped(null);
    setDupes(null);
    setNameCheck(null);
    setPauseState(null);
    setDeclined(null);
    setError(null);
    setPartialError(null);
  }

  // Answer to a mid-pile question: save (or drop) the questioned report,
  // then RESUME reading the rest of the pile from where it paused — the
  // same pages, the same loop position, nothing re-uploaded.
  async function answerPause(save) {
    const { kind, res, context } = pauseState;
    const {
      pages, jsons, groupStart, groupDate, resumeIndex, pendingGroup,
      savedSoFar, skippedSoFar,
    } = context;
    setPauseState(null);
    setNameCheck(null);
    setDupes(null);
    // Straight back to the loading screen while the answer is saved, so the
    // start screen doesn't flash in between
    setProgress({ done: resumeIndex ?? pages.length, total: pages.length, stage: "saving" });

    // Remember this spelling pair for the rest of the upload
    if (kind === "nameCheck" && save) {
      const pair = res.nameCheck.names.map((n) => n.name).sort();
      if (!answeredNamesRef.current.some((p) => p.join("|") === pair.join("|"))) {
        answeredNamesRef.current.push(pair);
      }
    }
    // Remember declined duplicates for the rest of the upload, and advance
    // the group position either way so the loop never replays a group.
    if (kind === "duplicate") {
      if (!save && res.duplicate) {
        const sig = `${res.duplicate.provider}|${res.duplicate.date}|${res.duplicate.count}`;
        declinedDupesRef.current.push(sig);
      }
      // Whether saved or declined, the group is decided: move the refs past it
      if (resumeIndex != null) {
        groupStartRef.current = resumeIndex;
        groupDateRef.current = context.groupDate ?? null;
      }
    }

    try {
      // Save the questioned report if the person said yes; if not, record
      // it as "to check later" so it's easy to find and re-add afterwards.
      if (save) {
        const groupJsons = pendingGroup
          ? pendingGroup.groupJsons
          : jsons.slice(groupStart, resumeIndex);
        const groupPages = pendingGroup
          ? pendingGroup.groupPages
          : pages.slice(groupStart, resumeIndex);
        const saveRes = await fetchWithTimeout("/api/save-one", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsons: groupJsons, pages: await uploadPages(groupPages), confirm: true, answeredNames: answeredNamesRef.current, declinedDupes: declinedDupesRef.current }),
        });
        if (saveRes.saved) savedSoFar.push(saveRes.saved);
        skippedSoFar.push(...droppedFrom(saveRes, groupPages, pages));
      } else {
        const info = (pendingGroup?.groupJsons?.[0] || jsons[groupStart] || {}).report || {};
        const names = res.nameCheck?.names?.map((n) => n.name) || [];
        setDeclined((prev) => [
          ...(prev || []),
          {
            date: info.date_as_printed || info.date || null,
            provider: info.provider || null,
            fromPage: (pendingGroup ? 0 : groupStart) + 1,
            toPage: pendingGroup ? pages.length : resumeIndex,
            reason:
              kind === "nameCheck"
                ? `Names printed: ${names.join(" / ")}`
                : "Already saved before (duplicate)",
          },
        ]);
      }

      if (resumeIndex == null) {
        // The pile was finished; this was the last report
        forgetUpload();
        setProgress(null);
        setSavedList(savedSoFar.length > 0 ? savedSoFar : null);
        setSkipped(skippedSoFar.length > 0 ? [skippedSoFar] : null);
        setFacts(null);
        return;
      }

      // Resume: continue reading from resumeIndex
      rememberFrom(resumeIndex);
      setProgress({ done: resumeIndex, total: pages.length });
      setFacts((prev) => (prev ? { ...prev, savedCount: savedSoFar.length } : prev));

      const PARALLEL = 3;
      for (let batchStart = resumeIndex; batchStart < pages.length; batchStart += PARALLEL) {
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
          const res2 = responses[i - batchStart];
          jsons.push(res2.json);
          setProgress({ done: i + 1, total: pages.length });

          const pageReport = res2.json.report || {};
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
              results: prev.results + (res2.json.results?.length || 0),
            };
          });

          const pageDate = pageReport.date ?? null;
          const isNewDate =
            jsons.length > 1 &&
            pageDate !== null &&
            groupDateRef.current !== null &&
            !sameVisit(pageDate, groupDateRef.current, "", "");

          if (isNewDate) {
            setProgress((p) => ({ ...p, stage: "saving" }));
            // The group that just completed: from the current group start to i
            const gs = groupStartRef.current;
            const groupJsons = jsons.slice(gs, i);
            const groupPages = pages.slice(gs, i);
            const saveRes = await fetchWithTimeout("/api/save-one", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ jsons: groupJsons, pages: await uploadPages(groupPages), answeredNames: answeredNamesRef.current, declinedDupes: declinedDupesRef.current }),
            });
            if (saveRes.error) throw new Error(saveRes.error);
            skippedSoFar.push(...droppedFrom(saveRes, groupPages, pages));
            if (saveRes.nameCheck || saveRes.duplicate) {
              jsons.splice(i); // page i is read again on resume (see readLoop)
              setPauseState({
                kind: saveRes.nameCheck ? "nameCheck" : "duplicate",
                res: saveRes,
                context: {
                  pages, jsons,
                  groupStart: gs,
                  groupDate: pageDate,
                  resumeIndex: i,
                  pendingGroup: null,
                  savedSoFar, skippedSoFar,
                },
              });
              setProgress(null);
              return;
            }
            if (saveRes.saved) savedSoFar.push(saveRes.saved);
            setFacts((prev) => (prev ? { ...prev, savedCount: savedSoFar.length } : prev));
            groupStartRef.current = i;
            groupDateRef.current = pageDate;
            rememberFrom(i);
          } else if (jsons.length === resumeIndex + 1) {
            groupDateRef.current = groupDateRef.current ?? pageDate;
          }
        }
      }

      // Save the final group
      setProgress((p) => ({ ...p, stage: "saving" }));
      const gs = groupStartRef.current;
      const groupJsons = jsons.slice(gs);
      const groupPages = pages.slice(gs);
      const finalRes = await fetchWithTimeout("/api/save-one", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsons: groupJsons, pages: await uploadPages(groupPages), answeredNames: answeredNamesRef.current, declinedDupes: declinedDupesRef.current }),
      });
      setProgress(null);
      if (finalRes.nameCheck || finalRes.duplicate) {
        setPauseState({
          kind: finalRes.nameCheck ? "nameCheck" : "duplicate",
          res: finalRes,
          context: {
            pages, jsons,
            groupStart: gs,
            groupDate: groupDateRef.current,
            resumeIndex: null,
            pendingGroup: { groupJsons, groupPages },
            savedSoFar, skippedSoFar,
          },
        });
        return;
      }
      if (finalRes.saved) savedSoFar.push(finalRes.saved);
      skippedSoFar.push(...droppedFrom(finalRes, groupPages, pages));
      forgetUpload();
      setSavedList(savedSoFar.length > 0 ? savedSoFar : null);
      setSkipped(skippedSoFar.length > 0 ? [skippedSoFar] : null);
      setFacts(null);
    } catch (err) {
      setProgress(null);
      setFacts(null);
      setSavedList(savedSoFar.length > 0 ? savedSoFar : null);
      setSkipped(skippedSoFar.length > 0 ? [skippedSoFar] : null);
      setPartialError({
        message: err.message,
        savedCount: savedSoFar.length,
        lastRead: pauseState?.context?.lastRead || null,
        total: pages.length,
      });
    }
  }

  // Legacy resolver kept for the Saved screen's flow; ask screens now go
  // through answerPause (which resumes reading).
  async function resolvePending(confirm) {
    if (pauseState) return answerPause(confirm);
    setSavedList(null);
  }

  if (converting) {
    // Modal from the moment files are picked: PDF conversion takes seconds
    // and navigating away during it silently kills the upload. Nothing is
    // clickable until real progress takes over.
    return (
      <div className="page">
        <h1 style={{ fontSize: 26 }}>Turning your document into pages…</h1>
        <div className="reading-section" style={{ marginTop: 16 }}>
          <div className="mono" style={{ fontSize: 22, fontWeight: 700 }}>
            {convertingLabel}
          </div>
          <p className="small" style={{ marginTop: 10 }}>
            A big PDF can take a little while. Please keep this screen open.
          </p>
        </div>
      </div>
    );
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
          </div>
          <p className="small" style={{ marginTop: 10 }}>
            About a minute a page. Please keep this screen open.
          </p>
        </div>

        <h2>What the pages say so far</h2>
        {facts ? (
          <div className="rows">
            <FactRow
              label="Now reading"
              value={[facts.type, formatDate(facts.date)].filter(Boolean).join(" · ")}
            />
            <FactRow label="From" value={facts.provider} />
            <FactRow
              label="Found so far"
              value={
                facts.reportsFound > 0
                  ? `${facts.reportsFound} report${facts.reportsFound === 1 ? "" : "s"}, ${facts.results} result${facts.results === 1 ? "" : "s"}`
                  : null
              }
            />
            <FactRow
              label="Saved"
              value={
                facts.savedCount > 0
                  ? `${facts.savedCount} so far`
                  : facts.reportsFound > 0
                    ? "Saving as each report finishes"
                    : null
              }
            />
          </div>
        ) : (
          <p className="small">Still looking…</p>
        )}

        {stale && (
          <div className="box" style={{ marginTop: 16 }}>
            <strong>Your reports were saved.</strong>
            <p className="small" style={{ marginTop: 4 }}>
              This screen didn&apos;t move on by itself.{" "}
              <a href="/reports">Go to My reports →</a>
            </p>
          </div>
        )}
      </div>
    );
  }

  if (pauseState) {
    const isNameCheck = pauseState.kind === "nameCheck";
    const hasRest = pauseState.context.resumeIndex != null;
    const savedCount = pauseState.context.savedSoFar?.length || 0;
    return (
      <div className="page">
        <div className="top-bar">
          <a href="/reports">← My reports</a>
        </div>
        {isNameCheck ? (
          <NameQuestion pauseState={pauseState} onAnswer={answerPause} />
        ) : (
          <DuplicateQuestion pauseState={pauseState} onAnswer={answerPause} />
        )}
        {savedCount > 0 && (
          <p className="small" style={{ marginTop: 8 }}>
            {savedCount} report{savedCount === 1 ? " was" : "s were"} already saved
            from this pile.
          </p>
        )}
        {hasRest ? (
          <p className="small" style={{ marginTop: 4 }}>
            After you answer, reading continues from page{" "}
            {pauseState.context.resumeIndex + 1} of {pauseState.context.pages.length}.
          </p>
        ) : (
          <p className="small" style={{ marginTop: 4 }}>
            This was the last report in the pile.
          </p>
        )}
        <p className="footer-note">
          This app keeps your reports in one place. It doesn&apos;t give medical
          advice.
        </p>
      </div>
    );
  }

  // Also when nothing was saved: say why (not a report, unreadable, or the
  // reading failed) instead of silently going back to the start
  if (savedList || skipped || partialError) {
    const list = savedList || [];
    // No back link here: the buttons below are the way on ("See my saved
    // reports" / "Add another report"), so nothing looks unfinished
    return (
      <div className="page">
        <h1>{partialError ? "The reading stopped" : list.length ? "✓ Saved" : "Nothing was saved"}</h1>
        {partialError ? (
          <>
            <p style={{ marginTop: 16 }}>
              {friendlyError(partialError.message)}{" "}
              {partialError.savedCount > 0
                ? `${partialError.savedCount} report${partialError.savedCount === 1 ? " was" : "s were"} saved before it stopped.`
                : "Nothing from this upload was saved yet."}
            </p>
            {leftover ? (
              <div className="strong-box" style={{ marginTop: 16, display: "grid", gap: 12 }}>
                <strong>
                  {leftover.length} page{leftover.length === 1 ? "" : "s"} still to read
                </strong>
                <button className="primary-button" onClick={continueUpload}>
                  Continue reading
                </button>
              </div>
            ) : (
              partialError.lastRead?.page > 0 && (
                <p className="small" style={{ marginTop: 8 }}>
                  It stopped after page {partialError.lastRead.page} of{" "}
                  {partialError.total}
                  {partialError.lastRead.date
                    ? ` (the pages around ${formatDate(partialError.lastRead.date)}${partialError.lastRead.provider ? `, ${partialError.lastRead.provider}` : ""})`
                    : ""}
                  . Add the pages after {partialError.lastRead.page} again. If any are
                  already saved, the app will ask before saving them twice.
                </p>
              )
            )}
          </>
        ) : list.length === 0 ? null : list.length === 1 ? (
          <p style={{ marginTop: 16 }}>
            {list[0].count} results were added to your reports.
          </p>
        ) : (
          <p style={{ marginTop: 16 }}>
            {list.length} reports were found and saved, one for each
            date:
          </p>
        )}
        {list.length > 1 && (
          <div className="rows" style={{ marginTop: 16 }}>
            {list.map((s) => (
              <div className="row" key={s.id}>
                <strong>{formatDate(s.date) || "No date found"}</strong>
                <div className="small">{s.count} results</div>
              </div>
            ))}
          </div>
        )}
        {declined && declined.length > 0 && (
          <div
            className="box"
            style={{ marginTop: 16, borderColor: "var(--band-edge)" }}
          >
            <strong>To check later — not saved</strong>
            {declined.map((d, i) => (
              <div
                key={i}
                style={{
                  marginTop: 8,
                  paddingTop: 8,
                  borderTop: i > 0 ? "1px solid var(--rule)" : "none",
                }}
              >
                <strong>
                  {formatDate(d.date) || "No date read"} · {d.provider || "provider not read"}
                </strong>
                <p className="small" style={{ marginTop: 2 }}>
                  Pages {d.fromPage}
                  {d.toPage > d.fromPage ? `–${d.toPage}` : ""} of this upload ·{" "}
                  {d.reason}
                </p>
              </div>
            ))}
            <p className="small" style={{ marginTop: 8 }}>
              When you&apos;ve checked the papers, add these pages again and
              save them.
            </p>
          </div>
        )}
        {skipped && skipped.flat().length > 0 && (
          <div className="strong-box" style={{ marginTop: 16 }}>
            <strong>
              {skipped.flat().length === 1 ? "This page was" : `These ${skipped.flat().length} pages were`} not saved
            </strong>
            <p className="small" style={{ marginTop: 4 }}>
              No results or report lines were found on {skipped.flat().length === 1 ? "it" : "them"}.
              If a page is part of a medical report, take its photo again: flat, in good
              light, the whole page in the picture. Then tap Add another report.
            </p>
            <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {skipped.flat().map((s) => (
                <figure key={s.page}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local photo, not a site image */}
                  <img
                    src={s.image}
                    alt={`Page ${s.page}, not saved`}
                    style={{ width: "100%", border: "1px solid var(--border)", borderRadius: 6, display: "block" }}
                  />
                  <figcaption className="small" style={{ marginTop: 4, fontWeight: 700 }}>
                    Page {s.page}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}
        <div style={{ marginTop: 32, display: "grid", gap: 12 }}>
          <a className={partialError && leftover ? "secondary-button" : "primary-button"} href="/reports">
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
        <a href="/reports">← My reports</a>
      </div>
      <h1>Add a report</h1>
      <p style={{ marginTop: 16 }}>
        Blood tests, check-ups, X-rays, scans, letters from specialists,
        hospital discharge papers.
      </p>
      <p style={{ marginTop: 8 }}>
        You won&apos;t need to type. The app reads the pages for you.
      </p>

      {leftover && shots.length === 0 && (
        <div className="strong-box" style={{ marginTop: 24, display: "grid", gap: 12 }}>
          <p role="status" style={{ fontWeight: 800, fontSize: 20 }}>
            Your last upload didn&apos;t finish
          </p>
          <p className="small">
            {leftover.length} page{leftover.length === 1 ? " wasn't" : "s weren't"} saved yet.
            Reports saved before it stopped are already in My reports.
          </p>
          <button className="primary-button" onClick={continueUpload}>
            Continue with {leftover.length === 1 ? "this page" : `these ${leftover.length} pages`}
          </button>
          <button className="secondary-button" onClick={startFresh}>
            Start fresh
          </button>
        </div>
      )}

      {shots.length === 0 ? (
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
      ) : (
        <div className="strong-box" style={{ marginTop: 32, display: "grid", gap: 12 }}>
          <p role="status" style={{ fontWeight: 800, fontSize: 20 }}>
            {shots.length} page{shots.length === 1 ? "" : "s"} taken
          </p>
          <p className="small">Take a photo of every page, then read them together.</p>
          <button className="secondary-button" onClick={() => cameraInput.current.click()}>
            Take the next page
          </button>
          <button
            className="primary-button"
            onClick={() => {
              const files = shots;
              setShots([]);
              handleFiles(files);
            }}
          >
            Read {shots.length === 1 ? "this page" : `these ${shots.length} pages`}
          </button>
          <button
            className="small"
            style={{ background: "none", border: "none", color: "var(--blue)", textDecoration: "underline", minHeight: 44 }}
            onClick={() => setShots([])}
          >
            Start again
          </button>
        </div>
      )}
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
        onChange={(e) => {
          const picked = Array.from(e.target.files);
          e.target.value = ""; // so the next photo always triggers a change
          setShots((s) => [...s, ...picked]);
        }}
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
        <p className="small" style={{ marginTop: 16, color: "var(--ink)", fontWeight: 700 }}>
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

// fetch + JSON with a timeout, so a lost server or a stuck request surfaces
// as a readable error instead of a screen that hangs forever.
// Two names that differ only by a small typo (or swapped letters) — used
// only to word the question helpfully. Never decides anything: the ask
// screen shows both spellings either way.
function spellingsNear(a, b) {
  const strip = (s) =>
    String(s)
      .toUpperCase()
      .replace(/[^A-Z ]/g, "")
      .split(/\s+/)
      // courtesy titles aren't part of the name
      .filter((w) => !["MR", "MRS", "MS", "DR", "DATUK", "DATO"].includes(w));
  const wa = strip(a);
  const wb = strip(b);
  if (wa.length === 0 || wb.length === 0) return false;
  if (wa.length !== wb.length) return false;
  // Same words in a different order (AH KOW TAN vs TAN AH KOW — different labs
  // print name order differently): same name, near.
  if (
    wa.length === wb.length &&
    wa.every((w) => wb.includes(w)) &&
    wb.every((w) => wa.includes(w)) &&
    wa.join(" ") !== wb.join(" ")
  ) {
    return true;
  }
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
    // Vercel answers some failures (too large, timed out) with plain text
    if (!(res.headers.get("content-type") || "").includes("json")) {
      return {
        error:
          res.status === 413
            ? "A page picture was too big to send. Take the photo again."
            : `The app couldn't finish (error ${res.status}). Try again, or add fewer pages at once.`,
      };
    }
    return await res.json();
  } catch (err) {
    if (err.name === "AbortError") {
      return { error: "The app stopped responding. Try again, or add fewer pages at once." };
    }
    return { error: "The internet connection dropped." };
  } finally {
    clearTimeout(timer);
  }
}

// Name question: the person always decides. Near-identical spellings get a
// clearer question pointing at the paper.
function NameQuestion({ pauseState, onAnswer }) {
  const { names, idName } = pauseState.res.nameCheck;
  const nearMiss =
    names.length === 2 && spellingsNear(names[0].name, names[1].name);
  return (
    <>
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
            spell names differently), it&apos;s the same person, so save it.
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
      <div style={{ marginTop: 24, display: "grid", gap: 12 }}>
        <button className="primary-button" onClick={() => onAnswer(true)}>
          Same person, save it
        </button>
        <button className="secondary-button" onClick={() => onAnswer(false)}>
          Don&apos;t save it. I&apos;ll check the pages
        </button>
      </div>
    </>
  );
}

function DuplicateQuestion({ pauseState, onAnswer }) {
  const d = pauseState.res.duplicate;
  return (
    <>
      <h1 style={{ fontSize: 26 }}>You already saved this report</h1>
      <div className="strong-box" style={{ marginTop: 16 }}>
        <p>
          A report from <strong>{d.provider || "the same provider"}</strong>
           , dated <strong>{formatDate(d.date) || "the same date"}</strong>, with{" "}
          {d.count} results, is already in your reports.
        </p>
        <p className="small" style={{ marginTop: 8 }}>
          Saving the same report twice puts every number twice in your tests
          and graphs.
        </p>
      </div>
      <div style={{ marginTop: 24, display: "grid", gap: 12 }}>
        <button className="primary-button" onClick={() => onAnswer(false)}>
          Don&apos;t save it again
        </button>
        <button className="secondary-button" onClick={() => onAnswer(true)}>
          Save it anyway
        </button>
      </div>
    </>
  );
}

// Pages a save left out (nothing found on them): their number in the whole
// pile (the server counts within one report) and their photo, to show them
function droppedFrom(res, groupPages, pages) {
  return (res.droppedPages || []).map((n) => ({
    page: pages.indexOf(groupPages[n - 1]) + 1,
    image: groupPages[n - 1],
  }));
}

// Turn the raw error into a sentence a person can act on
function friendlyError(message) {
  const m = String(message || "");
  if (m.includes("expected JSON shape")) {
    return "The app couldn't read one page. This happens with blurred or very crowded pages.";
  }
  if (m.includes("stopped responding") || m.includes("timeout")) {
    return "One page took too long to read.";
  }
  return m;
}
