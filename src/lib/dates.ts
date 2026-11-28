/** "Nov 19" this year, "Nov 19, 2025" otherwise. Input is a Toronto-local timestamp. */
export function shortDate(local: string, now = new Date()) {
  const d = new Date(`${local.slice(0, 10)}T12:00:00Z`);
  const sameYear = d.getUTCFullYear() === now.getUTCFullYear();
  return d.toLocaleDateString("en-CA", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }), timeZone: "UTC" });
}

/** "Nov 19 at 7:42 a.m." */
export function dateTime(local: string) {
  const [h, m] = local.slice(11, 16).split(":").map(Number);
  const time = Number.isNaN(h) ? "" : ` at ${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a.m." : "p.m."}`;
  return `${shortDate(local)}${time}`;
}
