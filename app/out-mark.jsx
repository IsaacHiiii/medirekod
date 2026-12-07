// The one sign for "outside the lab's range" next to a value, on every
// screen. The printed H, L, * or High/Low decide it but are never shown.
export default function OutMark() {
  return (
    <span className="out-of-range" style={{ marginLeft: 6 }}>
      <span aria-hidden="true">■</span>
      <span className="sr-only"> outside the lab&apos;s range</span>
    </span>
  );
}
