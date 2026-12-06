"use client";

import { useState } from "react";

export default function PinButton({ test, pinned }) {
  const [isPinned, setIsPinned] = useState(pinned);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    const res = await fetch("/api/pins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ test, action: isPinned ? "remove" : "add" }),
    }).then((r) => r.json());
    setBusy(false);
    if (!res.error) setIsPinned(!isPinned);
  }

  return (
    <button className="secondary-button" onClick={toggle} disabled={busy}>
      {isPinned ? "✓ On Show doctor — tap to remove" : "Add to Show doctor"}
    </button>
  );
}
