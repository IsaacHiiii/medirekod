"use client";

// Back link that goes to the page you actually came from, falling back to
// the given href when there's no history (e.g. opened in a new tab).
// `guard` (optional): a function returning true when leaving should ask
// first (e.g. unsaved form edits).
export default function BackLink({ href, children, guard }) {
  return (
    <a
      href={href}
      onClick={(e) => {
        if (guard && guard()) {
          const ok = confirm(
            "You have unsaved changes. Leave without saving? Your edits will be lost."
          );
          if (!ok) {
            e.preventDefault();
            return;
          }
        }
        if (window.history.length > 1) {
          e.preventDefault();
          window.history.back();
        }
      }}
      className="small"
    >
      {children}
    </a>
  );
}
