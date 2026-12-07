// Screen-reader words for "outside the lab's range" next to a value; on
// screen the orange value says it. The printed H, L, * or High/Low decide it but are never shown.
export default function OutMark() {
  return (
    <span className="sr-only"> outside the lab&apos;s range</span>
  );
}
