// Data that every page reads (the business list, events, the town and its
// categories) is kept for up to a minute instead of being fetched from the
// database on every visit: Render's free instance and the trip to Neon make each
// query slow. Anything that changes that data clears it straight away, so an
// edit, a claim or an approval still shows on the next page load.
import "server-only";
import { revalidateTag } from "next/cache";

export const CACHE_TAGS = {
  businesses: "businesses",
  events: "events",
  town: "town",
} as const;

/** Seconds a saved copy may be reused when nothing has cleared it. */
export const REUSE_SECONDS = 60;

function clear(tag: string) {
  try {
    revalidateTag(tag);
  } catch {
    // Outside a request (seed scripts, tests) there's nothing saved to clear.
  }
}

/** Call after any change to a business: details, hours, claims, closures, new listings. */
export const businessesChanged = () => clear(CACHE_TAGS.businesses);
/** Call after any change to an event, such as a newly approved one. */
export const eventsChanged = () => clear(CACHE_TAGS.events);
