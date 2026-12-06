"use client";

// Back link that goes to the page you actually came from, falling back to
// the given href when there's no history (e.g. opened in a new tab).
export default function BackLink({ href, children }) {
  return (
    <a
      href={href}
      onClick={(e) => {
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
