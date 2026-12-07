import Link from "next/link";
import { listReports, loadReport } from "@/lib/store";

// Bottom tab bar: 78 px, three tabs, active tab has a 3 px blue line on top.
export default async function TabBar({ active }) {
  // Results waiting for a check against the paper: a number on My reports
  let toCheck = 0;
  for (const id of await listReports()) {
    try {
      toCheck += ((await loadReport(id)).results || []).filter((x) => !x.confident).length;
    } catch {
      // skip unreadable entries
    }
  }
  const tabs = [
    { key: "id", label: "My ID", href: "/" },
    { key: "tests", label: "My tests", href: "/tests" },
    { key: "reports", label: "My reports", href: "/reports" },
  ];
  return (
    <nav
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        background: "var(--sheet)",
        borderTop: "1px solid var(--border)",
        display: "flex",
        justifyContent: "center",
        zIndex: 10,
      }}
    >
      <div
        style={{
          display: "flex",
          width: "100%",
          maxWidth: 480,
        }}
      >
        {tabs.map((t) => {
          const isActive = t.key === active;
          return (
            <Link
              key={t.key}
              href={t.href}
              aria-label={t.key === "reports" && toCheck ? `My reports, ${toCheck} to check` : undefined}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                height: 78,
                borderTop: isActive ? "3px solid var(--blue)" : "3px solid transparent",
                color: isActive ? "var(--blue)" : "var(--muted)",
                fontWeight: isActive ? 800 : 400,
                fontSize: 14,
                gap: 4,
              }}
            >
              <span>
                {t.label}
                {t.key === "reports" && toCheck > 0 && (
                  <span
                    aria-hidden="true"
                    style={{
                      display: "inline-block",
                      marginLeft: 6,
                      minWidth: 22,
                      padding: "0 6px",
                      borderRadius: 11,
                      background: "var(--ink)",
                      color: "var(--sheet)",
                      fontWeight: 800,
                      fontSize: 13,
                      lineHeight: "22px",
                      textAlign: "center",
                    }}
                  >
                    {toCheck}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
