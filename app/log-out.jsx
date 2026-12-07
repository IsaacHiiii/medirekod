"use client";

import { browserDb } from "@/lib/supabase-browser";

// Log out of this phone; the next visit asks for a new email code
export default function LogOut() {
  return (
    <button
      className="secondary-button"
      style={{ marginTop: 24 }}
      onClick={async () => {
        await browserDb().auth.signOut();
        window.location.href = "/login";
      }}
    >
      Log out
    </button>
  );
}
