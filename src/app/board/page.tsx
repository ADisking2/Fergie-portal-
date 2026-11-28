import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

export const metadata: Metadata = { title: "Community board" };

export default async function Board() {
  // Only approved posts are public. Newest first, no ranking.
  const posts = await db
    .select({
      id: schema.boardPosts.id,
      title: schema.boardPosts.title,
      body: schema.boardPosts.body,
      created: schema.boardPosts.created,
      replyCount: schema.boardPosts.replyCount,
    })
    .from(schema.boardPosts)
    .where(eq(schema.boardPosts.status, "approved"))
    .orderBy(desc(schema.boardPosts.created))
    .limit(30);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-serif text-3xl font-semibold">Community board</h1>
      <ul className="flex flex-col gap-3">
        {posts.map((p) => (
          <li key={p.id} className="rounded-xl border border-stone-200 bg-white p-4">
            <h2 className="font-semibold">{p.title}</h2>
            <p className="text-ink-soft">{p.body}</p>
            <p className="pt-1 text-xs text-ink-soft">
              {new Date(p.created).toLocaleDateString("en-CA", { month: "short", day: "numeric" })} ·{" "}
              {p.replyCount} {p.replyCount === 1 ? "reply" : "replies"}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
