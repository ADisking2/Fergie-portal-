import { DAY_NAMES, WEEK_ORDER, type WeeklyHours } from "@/lib/hours";
import { hintCls, inputCls } from "@/lib/ui";

/**
 * The seven-day hours editor. Nothing changes unless the box is ticked, and then
 * every day must be set, so nobody marks a day closed by accident.
 */
export function HoursFields({ hours, isNew = false }: { hours: WeeklyHours | null; isNew?: boolean }) {
  return (
    <fieldset className="flex flex-col gap-3 rounded-card border border-border bg-white p-4">
      <legend className="px-1 font-semibold">Hours</legend>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="change_hours" className="size-5 accent-plum" />
        {isNew ? "I know the hours (all seven days)" : hours ? "Change the hours" : "Add the hours (all seven days)"}
      </label>
      <p className={hintCls}>
        {isNew
          ? "Leave this unticked if you're not sure. The listing will say “Hours unknown” until someone adds them."
          : hours
            ? "Leave this unticked to keep the hours as they are."
            : "These hours are unknown right now. Only add them if you're sure."}
      </p>
      <div className="flex flex-col divide-y divide-border">
        {WEEK_ORDER.map((d) => {
          const r = hours?.[d];
          const mode = r === undefined ? "" : r.length ? "open" : "closed";
          return (
            <div key={d} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2">
              <span className="w-28 font-medium">{DAY_NAMES[d]}</span>
              <select name={`hours_${d}_mode`} defaultValue={mode} aria-label={`${DAY_NAMES[d]}: open or closed`} className={`${inputCls} w-auto`}>
                <option value="" disabled>Choose</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
              </select>
              <input type="time" name={`hours_${d}_open`} defaultValue={r?.[0]?.[0] ?? ""} aria-label={`${DAY_NAMES[d]} opens`} className={`${inputCls} w-auto`} />
              <span aria-hidden>to</span>
              <input type="time" name={`hours_${d}_close`} defaultValue={r?.[0]?.[1] ?? ""} aria-label={`${DAY_NAMES[d]} closes`} className={`${inputCls} w-auto`} />
            </div>
          );
        })}
      </div>
      <p className={hintCls}>Open past midnight? Set a closing time earlier than the opening time.</p>
    </fieldset>
  );
}
