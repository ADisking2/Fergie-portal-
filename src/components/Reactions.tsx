import { Hand, Heart, ThumbsUp, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { reactAction } from "@/app/actions/board";
import { REACTIONS } from "@/lib/boardRules";

/** One icon per reaction, shown beside its word (never instead of it). */
export const REACTION_ICONS: Record<string, LucideIcon> = { thanks: Heart, helpful: ThumbsUp, me_too: Hand };

/** Count chips in the style of the reference's vote buttons. */
export const reactionChip = "inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-sm font-semibold transition-colors";

type Props = {
  postId: string;
  targetKind: "post" | "reply";
  targetId: string;
  allowed: string[];
  counts: Record<string, number>;
  mine: string[];
  canReact: boolean; // signed in and not the author
  signedIn: boolean;
};

export function Reactions({ postId, targetKind, targetId, allowed, counts, mine, canReact, signedIn }: Props) {
  const chip = reactionChip;
  return (
    <div className="flex flex-wrap gap-2">
      {allowed.map((k) => {
        const n = counts[k] ?? 0;
        const on = mine.includes(k);
        const Icon = REACTION_ICONS[k];
        const label = (
          <>
            {Icon && <Icon aria-hidden="true" className="size-4" />}
            {REACTIONS[k]}
            {n > 0 && <span className="tabular-nums">{n}</span>}
          </>
        );
        if (!canReact) {
          return signedIn ? (
            <span key={k} className={`${chip} bg-muted text-muted-foreground`}>{label}</span>
          ) : (
            <Link key={k} href={`/login?next=/board/${postId}`} prefetch={false} className={`${chip} bg-vote/10 text-vote-ink hover:bg-vote/20`} aria-label={`${REACTIONS[k]}${n ? `, ${n}` : ""}. Sign in to react`}>
              {label}
            </Link>
          );
        }
        return (
          <form key={k} action={reactAction}>
            <input type="hidden" name="postId" value={postId} />
            <input type="hidden" name="targetKind" value={targetKind} />
            <input type="hidden" name="targetId" value={targetId} />
            <input type="hidden" name="kind" value={k} />
            <button
              aria-pressed={on}
              className={`${chip} ${on ? "bg-vote text-white shadow-sm shadow-vote/30" : "bg-vote/10 text-vote-ink hover:bg-vote/20"}`}
            >
              {label}
            </button>
          </form>
        );
      })}
    </div>
  );
}
