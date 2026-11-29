"use client";

import { CalendarCheck, Globe, Navigation, Phone } from "lucide-react";
import { btn } from "@/lib/ui";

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
  /** On phones, show only Call and Directions; Book and Website wait on the business page. */
  compact?: boolean;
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

export function ContactButtons({ businessId, phone, website, bookingUrl, directions, closedForGood, size = "md", compact = false }: Props) {
  const big = size === "lg";
  // Phones: Call and Directions span the full width (one per row on business pages,
  // side by side on list cards). Wider screens: a row of buttons.
  // A lone last button on a two-column phone row spans the whole row.
  const layout = big
    ? "grid grid-cols-1 gap-2 sm:flex sm:flex-wrap"
    : compact
      ? `grid gap-2 sm:flex sm:flex-wrap ${phone && !closedForGood ? "grid-cols-2" : "grid-cols-1"}`
      : "grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&>:last-child:nth-child(odd)]:col-span-2";
  const sizing = big ? "min-h-12 text-lg" : "";
  const extra = compact ? "max-sm:hidden" : "";
  const icon = big ? "size-5" : "size-4";
  if (compact && closedForGood && !website) return null;

  return (
    <div className={layout}>
      {phone && !closedForGood && (
        <a href={`tel:${phone}`} className={`${big ? btn.primary : btn.secondary} ${sizing}`} onClick={() => count(businessId, "call")}>
          <Phone aria-hidden="true" className={icon} />
          Call
        </a>
      )}
      {!closedForGood && (
        <a href={directions} rel="noopener" className={`${phone || !big ? btn.secondary : btn.primary} ${sizing}`} onClick={() => count(businessId, "directions")}>
          <Navigation aria-hidden="true" className={icon} />
          Directions
        </a>
      )}
      {bookingUrl && !closedForGood && (
        <a href={bookingUrl} rel="noopener" className={`${btn.secondary} ${sizing} ${extra}`} onClick={() => count(businessId, "booking")}>
          <CalendarCheck aria-hidden="true" className={icon} />
          Book
        </a>
      )}
      {website && (
        <a href={website} rel="noopener" className={`${btn.secondary} ${sizing} ${extra}`} onClick={() => count(businessId, "website")}>
          <Globe aria-hidden="true" className={icon} />
          Website
        </a>
      )}
    </div>
  );
}
