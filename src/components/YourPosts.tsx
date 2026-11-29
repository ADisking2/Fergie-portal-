import Link from "next/link";
import { formatDate } from "@/lib/facts";
import { pill } from "@/lib/ui";

type Post = { id: string; title: string; status: string; created: string; holdReason: string | null; rejectionReason: string | null };

/** Your own board posts that aren't public yet, so nothing you wrote disappears silently. */
export function YourPosts({ posts }: { posts: Post[] }) {
  if (!posts.length) return null;
  return (
    <ul className="flex flex-col gap-2">
      {posts.map((p) => (
        <li key={p.id} className="flex flex-col gap-1.5 rounded-card border border-border bg-white p-4">
          <Link href={`/board/${p.id}`} className="self-start font-bold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
            {p.title}
          </Link>
          <p className="text-sm text-muted-foreground">
            <span className={`${pill.base} ${p.status === "pending" ? pill.when : pill.closed} mr-1.5`}>{p.status === "pending" ? "Waiting for review" : "Not published"}</span>
            Posted {formatDate(p.created)}.{" "}
            {p.status === "pending"
              ? `Waiting for an admin to check it${p.holdReason && WHY[p.holdReason] ? `, because ${WHY[p.holdReason]}` : ""}. Only you can see it until then.`
              : `Not published${p.rejectionReason ? `: ${lowerFirst(p.rejectionReason)}` : ""}.`}
          </p>
        </li>
      ))}
    </ul>
  );
}

// Why a post was held, in words for its author.
const WHY: Record<string, string> = {
  random_check: "every so often a post is checked at random",
  first_post: "it's your first post",
  mentions_money: "it mentions money or payment",
  event_needs_review: "the event details need checking",
  business_promotion: "it reads like a business promotion",
};

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1).replace(/\.$/, "");
