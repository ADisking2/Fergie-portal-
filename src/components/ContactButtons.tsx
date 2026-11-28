"use client";

// Call / Directions / Website / Book. Each tap is counted anonymously
// (business + action only) so owners can see how many customers Fergie sent.
type Props = {
  businessId: string;
  phone: string | null;
  website: string | null;
  bookingUrl: string | null;
  directions: string;
  closedForGood?: boolean;
  size?: "md" | "lg";
};

function count(businessId: string, action: string) {
  try {
    const body = JSON.stringify({ businessId, action });
    if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" })))
      fetch("/api/track", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
  } catch {
    /* counting never blocks the tap */
  }
}

export function ContactButtons({ businessId, phone, website, bookingUrl, directions, closedForGood, size = "md" }: Props) {
  const big = size === "lg";
  const primary = `inline-flex items-center justify-center rounded-lg bg-river px-5 font-semibold text-white hover:bg-river-dark ${big ? "min-h-12 flex-1 text-lg sm:flex-none" : "min-h-11"}`;
  const secondary = `inline-flex items-center justify-center rounded-lg border-2 border-river px-5 font-semibold text-river hover:bg-river/5 ${big ? "min-h-12 flex-1 text-lg sm:flex-none" : "min-h-11"}`;

  return (
    <div className="flex flex-wrap gap-2">
      {phone && !closedForGood && (
        <a href={`tel:${phone}`} className={primary} onClick={() => count(businessId, "call")}>
          Call
        </a>
      )}
      {!closedForGood && (
        <a href={directions} rel="noopener" className={phone ? secondary : primary} onClick={() => count(businessId, "directions")}>
          Directions
        </a>
      )}
      {bookingUrl && !closedForGood && (
        <a href={bookingUrl} rel="noopener" className={secondary} onClick={() => count(businessId, "booking")}>
          Book
        </a>
      )}
      {website && (
        <a href={website} rel="noopener" className={secondary} onClick={() => count(businessId, "website")}>
          Website
        </a>
      )}
    </div>
  );
}
