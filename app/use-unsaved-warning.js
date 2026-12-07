"use client";

import { useEffect, useRef } from "react";

const MESSAGE = "You haven't saved this. Leave anyway? What you typed will be lost.";

// Every form on the page with unsaved typing (form -> its group), so one
// question covers them all
const unsaved = new Map();
const messages = new Map(); // form -> its own question, if it has one
const question = () => [...unsaved.keys()].map((k) => messages.get(k)).find(Boolean) || MESSAGE;

// Back swipe / back arrow: while something is unsaved, one extra history
// entry for this same page sits on top, so Back lands here first and asks.
let guarded = false; // the extra entry is on top
let reloadOnPop = false; // after a save: drop the extra entry, then reload
let linkOnPop = null; // after "Leave anyway" on a link: drop it, then follow the link

function guard() {
  if (unsaved.size > 0 && !guarded) {
    window.history.pushState(null, "", window.location.href);
    guarded = true;
  }
}

// Nothing unsaved any more while staying on the page: take the extra entry
// off again, so the next Back leaves at once
function unguard() {
  if (unsaved.size === 0 && guarded) {
    guarded = false;
    window.history.back();
  }
}

function onPopState() {
  if (reloadOnPop) {
    window.location.reload();
    return;
  }
  if (linkOnPop) {
    const a = linkOnPop;
    linkOnPop = null;
    if (a.isConnected) a.click();
    else window.location.assign(a.href);
    return;
  }
  if (!guarded) return; // our own history.back(), or a normal Back
  guarded = false; // the person used Back: the extra entry is gone
  if (unsaved.size === 0) return;
  if (confirm(question())) {
    unsaved.clear();
    window.history.back(); // now really leave
  } else {
    guard(); // stay, and keep catching Back
  }
}

// True when nothing (in `group`, if given) is unsaved, or the person agrees
// to lose it
export function confirmLeave(group) {
  const mine = [...unsaved].filter(([, g]) => !group || g === group).map(([k]) => k);
  if (mine.length === 0) return true;
  if (!confirm(question())) return false;
  mine.forEach((k) => unsaved.delete(k));
  // Edit mode off keeps the person on the page: drop the extra Back entry.
  // (A link tap is navigating away, so leave history alone then.)
  if (group) unguard();
  return true;
}

// One set of listeners for the whole page, however many forms are open, so
// each Back or link tap asks at most once
let listening = false;
function listenOnce() {
  if (listening) return;
  listening = true;
  window.addEventListener("beforeunload", (e) => {
    if (unsaved.size === 0) return;
    e.preventDefault();
    e.returnValue = "";
  });
  window.addEventListener("popstate", onPopState);
  // Capture phase: runs before Next's Link and the Back link handlers
  document.addEventListener(
    "click",
    (e) => {
      const a = e.target.closest?.("a[href]");
      if (!a || a.target === "_blank") return;
      const leave = confirmLeave();
      if (leave && !guarded) return; // follow the link as usual
      e.preventDefault();
      e.stopPropagation();
      if (leave) {
        // Take the extra Back entry off first, so it isn't left behind the
        // new page (Back would then need pressing twice to leave this one)
        guarded = false;
        linkOnPop = a;
        window.history.back();
      }
    },
    true
  );
}

// While `dirty`, ask before leaving: closing or reloading the tab, tapping
// any link on the page (Back, tab bar), and the phone's Back swipe. Returns
// reloadSaved(), which the form calls after a successful save in place of
// window.location.reload().
export default function useUnsavedWarning(dirty, group, message) {
  const me = useRef({});
  useEffect(() => {
    const key = me.current;
    messages.set(key, message);
    if (dirty) {
      unsaved.set(key, group);
      guard();
    } else {
      unsaved.delete(key);
      unguard();
    }
    // On unmount (leaving the page, edit mode off) only forget the form:
    // going back in history here would undo the navigation in progress
    return () => unsaved.delete(key);
  }, [dirty, group, message]);

  useEffect(listenOnce, []);

  return () => {
    unsaved.delete(me.current);
    if (guarded) {
      // Remove the extra entry first, then reload (in onPopState)
      guarded = false;
      reloadOnPop = true;
      window.history.back();
    } else {
      window.location.reload();
    }
  };
}
