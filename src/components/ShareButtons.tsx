"use client";

import { useState } from "react";

// One tap to share where people already talk. Uses the phone's own share sheet
// when there is one, with plain links as the fallback.
export function ShareButtons({ url, title, text }: { url: string; title: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const msg = `${title}: ${url}`;
  const links = [
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(msg)}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { label: "Text message", href: `sms:?&body=${encodeURIComponent(msg)}` },
    { label: "Email", href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n\n${url}`)}` },
  ];

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        /* cancelled: fall through to the list */
      }
    }
    setOpen((o) => !o);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setOpen(true);
    }
  }

  const btn = "inline-flex min-h-11 items-center rounded-button border border-border bg-white px-4 font-semibold text-plum hover:bg-muted";
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={share} className={btn} aria-expanded={open}>
          Share
        </button>
        <button type="button" onClick={copy} className={btn}>
          {copied ? "Link copied" : "Copy link"}
        </button>
      </div>
      {open && (
        <ul className="flex flex-wrap gap-2" aria-label="Share to">
          {links.map((l) => (
            <li key={l.label}>
              <a href={l.href} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center rounded-button bg-muted px-4 hover:bg-secondary">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      )}
      <span aria-live="polite" className="sr-only">{copied ? "Link copied" : ""}</span>
    </div>
  );
}
