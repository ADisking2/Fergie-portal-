import Link from "next/link";
import { reactAction } from "@/app/actions/board";
import { REACTIONS } from "@/lib/boardRules";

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
  const chip = "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm";
  return (
    <div className="flex flex-wrap gap-2">
      {allowed.map((k) => {
        const n = counts[k] ?? 0;
        const on = mine.includes(k);
        const label = (
          <>
            {REACTIONS[k]}
            {n > 0 && <span className="font-semibold">{n}</span>}
          </>
        );
        if (!canReact) {
          return signedIn ? (
            <span key={k} className={`${chip} border-border text-muted-foreground`}>{label}</span>
          ) : (
            <Link key={k} href={`/login?next=/board/${postId}`} prefetch={false} className={`${chip} border-border text-foreground hover:border-lavender`} aria-label={`${REACTIONS[k]}${n ? `, ${n}` : ""}. Sign in to react`}>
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
              className={`${chip} ${on ? "border-lavender bg-lavender text-white" : "border-border text-foreground hover:border-lavender"}`}
            >
              {label}
            </button>
          </form>
        );
      })}
    </div>
  );
}
