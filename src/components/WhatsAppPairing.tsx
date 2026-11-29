"use client";

import { MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { getPairingCodeAction } from "@/app/actions/whatsapp";
import { btn, hintCls } from "@/lib/ui";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const waLink = (digits: string, text: string) => `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;

/** Get a one-time code, then send it from WhatsApp. The code is only ever shown here, once. */
export function WhatsAppPairing({ digits, joinMessage, providerName }: { digits: string; joinMessage: string; providerName: string }) {
  const router = useRouter();
  const [state, run, pending] = useActionState(getPairingCodeAction, undefined);
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!state?.ok) return;
    const end = Date.parse(state.expiresAt);
    const tick = () => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [state]);

  const live = state?.ok && left !== null && left > 0;
  const expired = state?.ok && left === 0;

  const getCode = (label: string) => (
    <form action={run}>
      <button disabled={pending} className={`${btn.primary} w-full sm:w-auto`}>
        {pending ? "Getting a code…" : label}
      </button>
    </form>
  );

  if (!live)
    return (
      <div className="flex flex-col gap-3">
        {state && !state.ok && (
          <p role="alert" className="rounded-[12px] border border-danger/40 bg-danger/10 p-3 text-danger-ink">{state.error}</p>
        )}
        {expired && <p role="status" className="font-semibold">That code has expired. Get a new one.</p>}
        {getCode(expired ? "Get a new code" : "Get a pairing code")}
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <div role="status" className="flex flex-col gap-1 rounded-[12px] bg-lavender/20 p-4">
        <p className="text-sm font-semibold text-plum">Your code</p>
        <p className="select-all text-[1.75rem] font-bold tabular-nums tracking-[0.04em]">{state.code}</p>
        <p className="text-sm text-muted-foreground">
          Works once, for <span className="tabular-nums">{clock(left)}</span> more.
        </p>
      </div>

      <ol className="flex flex-col gap-3">
        <li className="flex flex-col gap-2">
          <p>
            <span className="font-semibold">1. Join the test line, the first time only.</span>{" "}
            Fergie&apos;s WhatsApp line runs on {providerName}&apos;s sandbox, which only answers numbers that have sent its join message.
            {joinMessage ? "" : " The site's admin can tell you what to send."}
          </p>
          {joinMessage && (
            <a href={waLink(digits, joinMessage)} rel="noopener" className={`${btn.secondary} w-full sm:w-auto sm:self-start`}>
              Send &ldquo;{joinMessage}&rdquo;
            </a>
          )}
        </li>
        <li className="flex flex-col gap-2">
          <p className="font-semibold">2. Send your code.</p>
          <a href={waLink(digits, state.code)} rel="noopener" className={`${btn.primary} w-full sm:w-auto sm:self-start`}>
            <MessageCircle aria-hidden="true" className="size-4" />
            Open in WhatsApp
          </a>
          <p className={hintCls}>WhatsApp opens with the code typed in. Tap send, and you&apos;ll get a reply when you&apos;re connected.</p>
        </li>
      </ol>

      <button type="button" onClick={() => router.refresh()} className={`${btn.secondary} w-full sm:w-auto sm:self-start`}>
        I&apos;ve sent it
      </button>
    </div>
  );
}
