"use client";

import { useState } from "react";

export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex gap-2">
        <input readOnly value={value} aria-label={label} onFocus={(e) => e.currentTarget.select()} className="min-h-11 w-full min-w-0 rounded-button border border-border bg-white px-3 font-mono text-sm" />
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setCopied(true);
              setTimeout(() => setCopied(false), 2500);
            } catch {
              /* the field is selectable as a fallback */
            }
          }}
          className="min-h-11 shrink-0 rounded-button bg-lavender px-4 font-semibold text-foreground hover:bg-lavender-hover"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <span aria-live="polite" className="sr-only">{copied ? "Copied" : ""}</span>
    </div>
  );
}
