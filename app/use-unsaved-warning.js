"use client";

import { useEffect, useRef } from "react";

const MESSAGE = "You haven't saved this. Leave anyway? What you typed will be lost.";

// While `dirty`, ask before leaving: closing or reloading the tab, and
// tapping any link on the page (Back, tab bar). Returns allowLeave(), to
// call just before the form's own reload after a successful save.
// shortcut: the phone's own Back gesture inside the app isn't caught; upgrade
// with a history guard if people lose edits that way.
export default function useUnsavedWarning(dirty) {
  const dirtyRef = useRef(false);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useEffect(() => {
    const onUnload = (e) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    // Capture phase: runs before Next's Link and the Back link handlers
    const onClick = (e) => {
      const a = e.target.closest?.("a[href]");
      if (!a || a.target === "_blank" || !dirtyRef.current) return;
      if (confirm(MESSAGE)) {
        dirtyRef.current = false;
        return;
      }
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

  return () => {
    dirtyRef.current = false;
  };
}
