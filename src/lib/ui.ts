// Shared classes for the Upvote-style look (see DESIGN.md). Every control is at
// least 44px tall; every text colour here reads at 4.5:1 or better.

export const inputCls =
  "min-h-11 w-full rounded-button border border-border bg-white px-3 text-foreground transition-colors hover:border-foreground/25";
export const labelCls = "flex flex-col gap-1 font-semibold";
export const hintCls = "text-sm font-normal text-muted-foreground";

const btnBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-button px-5 font-semibold transition-[background-color,box-shadow,opacity] disabled:opacity-60";

export const btn = {
  /** The main action: lavender with dark text. */
  primary: `${btnBase} bg-lavender text-foreground hover:bg-lavender-hover hover:shadow-lg hover:shadow-lavender/30`,
  /** The second action: white, outlined. */
  secondary: `${btnBase} border border-border bg-white text-foreground hover:bg-muted`,
  /** A strong action that isn't the page's main one (posting, admin decisions). */
  dark: `${btnBase} bg-primary text-primary-foreground hover:opacity-90`,
  /** A destructive decision. */
  danger: `${btnBase} border border-danger/40 bg-white text-danger-ink hover:bg-danger/10`,
};

/** Text links inside content. */
export const linkCls = "font-semibold text-plum underline decoration-plum/40 underline-offset-4 hover:decoration-plum";

/** Filter and suggestion chips; the current one is dark. */
export const chip =
  "inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-pill bg-secondary px-3.5 text-sm font-semibold text-secondary-foreground transition-colors hover:bg-lavender/40 aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground";

/** Small status pills. */
export const pill = {
  base: "inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-sm font-semibold",
  /** The large size, for the answer card and business page (16px). */
  lg: "inline-flex items-center gap-1 rounded-pill px-3 py-1 text-base font-semibold",
  open: "bg-success/10 text-success-ink",
  closed: "bg-danger/10 text-danger-ink",
  when: "bg-lavender/25 text-plum",
  unknown: "bg-muted text-muted-foreground",
  stale: "bg-secondary text-secondary-foreground",
  tag: "bg-secondary text-secondary-foreground",
};

/** Cards: white, parchment border, 16px corners. */
export const card = "rounded-card border border-border bg-white p-4 sm:p-5";
/** A card that is itself a link target: the border warms to lavender on hover. */
export const cardHover = `${card} card-lift hover:border-lavender hover:shadow-[0_12px_32px_-16px_rgba(30,20,60,0.18)]`;

/*
 * Lists on phones: one bordered panel with a hairline between rows, instead of a
 * stack of separate cards. From 640px up, each row is its own card again.
 */
export const listGroup =
  "flex flex-col max-sm:divide-y max-sm:divide-border max-sm:overflow-hidden max-sm:rounded-card max-sm:border max-sm:border-border max-sm:bg-white sm:gap-3";
/** A row in a listGroup that becomes a card from 640px up. */
export const listRow = "bg-white px-4 py-3.5 sm:rounded-card sm:border sm:border-border sm:p-5";
/** The same, for rows that are one big link: pressed tint on phones, lavender lift on hover. */
export const listRowLink = `${listRow} card-lift transition-colors active:bg-muted sm:active:bg-white sm:hover:border-lavender sm:hover:shadow-[0_12px_32px_-16px_rgba(30,20,60,0.18)]`;

/** A row of chips that swipes sideways on phones and wraps from 640px up. */
export const chipRow =
  "-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0";
