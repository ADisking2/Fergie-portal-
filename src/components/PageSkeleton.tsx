import { listGroup, listRow } from "@/lib/ui";

const bar = "rounded-pill bg-muted";

/**
 * What a page looks like while it's on its way: its heading, controls and a few
 * rows, in the page's own shapes, so a tap shows something straight away.
 * Screen readers hear "Loading" once; the shapes are hidden from them.
 */
export function PageSkeleton({ rows = 5, controls = 1, tile = false }: { rows?: number; controls?: number; tile?: boolean }) {
  return (
    <div role="status" className="flex flex-col gap-5 motion-safe:animate-pulse">
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true" className="flex flex-col gap-2">
        <div className={`h-8 w-56 max-w-full sm:h-10 sm:w-72 ${bar}`} />
        <div className={`h-4 w-44 max-w-full ${bar}`} />
      </div>
      {Array.from({ length: controls }, (_, i) => (
        <div key={i} aria-hidden="true" className={`h-12 w-full rounded-button bg-muted sm:max-w-md`} />
      ))}
      <ul aria-hidden="true" className={listGroup}>
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className={`flex gap-3.5 ${listRow}`}>
            {tile && <div className="h-16 w-14 shrink-0 rounded-button bg-muted sm:hidden" />}
            <div className="flex flex-1 flex-col gap-2.5">
              <div className={`h-5 w-3/5 ${bar}`} />
              <div className={`h-4 w-2/5 ${bar}`} />
              <div className="flex gap-2">
                <div className={`h-7 w-24 ${bar}`} />
                <div className={`h-7 w-32 ${bar}`} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
