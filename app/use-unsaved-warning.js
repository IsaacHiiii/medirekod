"use client";

import { useEffect, useRef } from "react";

const MESSAGE = "You haven't saved this. Leave anyway? What you typed will be lost.";

// Every form on the page with unsaved typing (form -> its group), so one
// question covers them all
const unsaved = new Map();

// True when nothing (in `group`, if given) is unsaved, or the person agrees
// to lose it
export function confirmLeave(group) {
  const mine = [...unsaved].filter(([, g]) => !group || g === group).map(([k]) => k);
  if (mine.length === 0) return true;
  if (!confirm(MESSAGE)) return false;
  mine.forEach((k) => unsaved.delete(k));
  return true;
}

// While `dirty`, ask before leaving: closing or reloading the tab, and
// tapping any link on the page (Back, tab bar). Returns allowLeave(), to
// call just before the form's own reload after a successful save.
// shortcut: the phone's own Back gesture inside the app isn't caught; upgrade
// with a history guard if people lose edits that way.
export default function useUnsavedWarning(dirty, group) {
  const me = useRef({});
  useEffect(() => {
    const key = me.current;
    if (dirty) unsaved.set(key, group);
    else unsaved.delete(key);
    return () => unsaved.delete(key);
  }, [dirty, group]);

  useEffect(() => {
    const onUnload = (e) => {
      if (unsaved.size === 0) return;
      e.preventDefault();
      e.returnValue = "";
    };
    // Capture phase: runs before Next's Link and the Back link handlers
    const onClick = (e) => {
      const a = e.target.closest?.("a[href]");
      if (!a || a.target === "_blank" || confirmLeave()) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return () => unsaved.delete(me.current);
}
