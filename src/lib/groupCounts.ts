// Group counts for business owners. Any group under 5 is hidden so no single
// customer can be picked out, and totals never give a hidden group away.

export const MIN_GROUP = 5;
const fmt = (n: number) => n.toLocaleString("en-CA");
export const isSmall = (n: number) => n > 0 && n < MIN_GROUP;
const joinLabels = (l: string[]) => (l.length <= 1 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1].toLowerCase()}`);

export type Cell = { label: string; n: number };

/**
 * The tiles and total for "customers sent". Small tiles are pooled into one; if the
 * pool is still under 5, the total is rounded so the hidden part can't be worked out
 * by subtracting the tiles that are shown.
 */
export function customerFigures(cells: Cell[]): { total: string; tiles: { label: string; value: string }[] } {
  const total = cells.reduce((s, c) => s + c.n, 0);
  const small = cells.filter((c) => isSmall(c.n));
  if (!small.length) return { total: fmt(total), tiles: cells.map((c) => ({ label: c.label, value: fmt(c.n) })) };

  const pool = small.reduce((s, c) => s + c.n, 0);
  const tiles = cells.filter((c) => !isSmall(c.n)).map((c) => ({ label: c.label, value: fmt(c.n) }));
  const pooled = { label: joinLabels(small.map((c) => c.label)), value: pool >= MIN_GROUP ? fmt(pool) : "Fewer than 5" };
  if (pool >= MIN_GROUP) return { total: fmt(total), tiles: [...tiles, pooled] };
  if (total < MIN_GROUP) return { total: "Fewer than 5", tiles: [...tiles, pooled] };
  return { total: `About ${fmt(Math.max(Math.round(total / MIN_GROUP) * MIN_GROUP, MIN_GROUP))}`, tiles: [...tiles, pooled] };
}
