import Link from "next/link";

// Bottom tab bar: 78 px, three tabs, active tab has a 3 px blue line on top.
export default function TabBar({ active }) {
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
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
