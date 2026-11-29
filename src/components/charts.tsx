// Small, dependency-free charts for the town dashboard. Emphasis colouring:
// one accent hue (purple) for what matters now, a recessive gray for context.
// Every bar's value is printed beside it or summed up in the chart's label, so
// marks don't each need a keyboard stop; hovering shows a tooltip, and every
// chart has a table view next to it.

const ACCENT = "#5c4a9e"; // vote ink purple, 7.2:1 on white
const MUTED = "#8c8170"; // 3.8:1 on white, for context marks

export function RankedBars({ items, unit, label }: { items: { label: string; value: number; note?: string }[]; unit: string; label: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul aria-label={label} className="flex flex-col gap-3">
      {items.map((i) => (
        <li key={i.label} className="grid grid-cols-[minmax(7rem,10rem)_1fr] items-center gap-3">
          <span className="text-sm font-medium">{i.label}</span>
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="group relative block h-5 rounded-r-[4px]"
              style={{ width: `${Math.max(2, (i.value / max) * 100)}%`, maxWidth: "calc(100% - 3.5rem)", background: ACCENT }}
            >
              <span role="tooltip" className="pointer-events-none absolute bottom-full left-0 z-10 mb-2 hidden w-max max-w-64 rounded-md bg-foreground px-2 py-1 text-xs text-white shadow group-hover:block">
                {i.label}: {i.value.toLocaleString("en-CA")} {unit}
                {i.note ? ` · ${i.note}` : ""}
              </span>
            </span>
            <span className="text-sm font-semibold tabular-nums">
              {i.value.toLocaleString("en-CA")}
              <span className="sr-only"> {unit}{i.note ? `, ${i.note}` : ""}</span>
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Weekly columns: the last 4 weeks in the accent, earlier weeks gray. */
export function WeeklyColumns({ weeks, label }: { weeks: { weekStart: string; n: number }[]; label: string }) {
  const max = Math.max(1, ...weeks.map((w) => w.n));
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-CA", { month: "short", day: "numeric", timeZone: "UTC" });
  const total = weeks.reduce((s, w) => s + w.n, 0);
  const recentTotal = weeks.slice(-4).reduce((s, w) => s + w.n, 0);
  const summary = `${label}, by week: ${total} over ${weeks.length} weeks from ${fmt(weeks[0].weekStart)}, ${recentTotal} in the last 4 weeks (${weeks.slice(-4).map((w) => w.n).join(", ")}).`;
  return (
    <div className="flex flex-col gap-1">
      <div role="img" aria-label={summary} className="flex h-14 items-end gap-[2px] border-b border-border">
        {weeks.map((w, i) => {
          const recent = i >= weeks.length - 4;
          return (
            <span key={w.weekStart} className="group relative flex h-full max-w-6 flex-1 items-end">
              <span className="block w-full rounded-t-[4px]" style={{ height: w.n ? `${Math.max(6, (w.n / max) * 100)}%` : "0", background: recent ? ACCENT : MUTED }} />
              <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden w-max -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-xs text-white shadow group-hover:block">
                Week of {fmt(w.weekStart)}: {w.n}
              </span>
            </span>
          );
        })}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{fmt(weeks[0].weekStart)}</span>
        <span>Last 4 weeks</span>
      </div>
    </div>
  );
}

export function StatTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-card border border-border bg-white p-4 sm:p-5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
      {note && <span className="text-sm text-muted-foreground">{note}</span>}
    </div>
  );
}
