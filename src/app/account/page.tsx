import type { Metadata } from "next";
import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { CircleCheck } from "lucide-react";
import { db, schema } from "@/db";
import { disconnectWhatsAppAction } from "@/app/actions/whatsapp";
import { WhatsAppPairing } from "@/components/WhatsAppPairing";
import { YourPosts } from "@/components/YourPosts";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/facts";
import { btn, card, hintCls, linkCls } from "@/lib/ui";
import { unpublishedPostsBy } from "@/lib/board";
import { lineConfig, ownWhatsAppStatus, pairingReady } from "@/lib/whatsapp/server";

export const metadata: Metadata = { title: "Your account" };

const ROLE_NAMES: Record<string, string> = {
  resident: "Resident",
  business_owner: "Business owner",
  admin: "Admin",
  staff: "Staff",
  organiser: "Organiser",
  creator: "Creator",
  reporter: "Reporter",
};

export default async function Account() {
  const user = await requireUser("/account");
  const owned = await db
    .select({ id: schema.businesses.id, name: schema.businesses.name })
    .from(schema.businesses)
    .where(and(eq(schema.businesses.claimOwnerUserId, user.id), eq(schema.businesses.claimStatus, "verified")));
  const posts = await unpublishedPostsBy(user.id);
  const whatsapp = await ownWhatsAppStatus(user.id);
  const line = lineConfig();

  return (
    <div className="flex max-w-prose flex-col gap-4">
      <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">{user.displayName}</h1>
      <dl className={`grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 ${card}`}>
        <dt className="font-medium">Email</dt>
        <dd>{user.email ?? "None"}</dd>
        <dt className="font-medium">Roles</dt>
        <dd>{user.roles.map((r) => ROLE_NAMES[r] ?? r).join(", ") || "Resident"}</dd>
        <dt className="font-medium">Verified owner of</dt>
        <dd>{owned.length ? owned.map((b) => b.name).join(", ") : "No businesses"}</dd>
      </dl>

      <section id="whatsapp" aria-labelledby="whatsapp-title" className={`flex scroll-mt-4 flex-col gap-3 ${card}`}>
        <h2 id="whatsapp-title" className="text-xl font-bold">{whatsapp.connected ? "WhatsApp" : "Connect WhatsApp"}</h2>
        {whatsapp.connected ? (
          <>
            <p className="flex items-start gap-2">
              <CircleCheck aria-hidden="true" className="mt-1 size-5 shrink-0 text-success-ink" />
              <span>
                Connected{whatsapp.ending ? ` to the number ending in ${whatsapp.ending}` : ""} since {formatDate(whatsapp.linkedAt)}. Send
                &ldquo;post:&rdquo; and your message to post on the board, or &ldquo;help&rdquo; to see what else you can do.
              </span>
            </p>
            <form action={disconnectWhatsAppAction}>
              <button className={`${btn.danger} w-full sm:w-auto`}>Disconnect</button>
            </form>
            <p className={hintCls}>Disconnecting deletes your number from Fergie. You can also send &ldquo;disconnect&rdquo; on WhatsApp.</p>
          </>
        ) : pairingReady() ? (
          <>
            <p>
              Post to the community board by sending a WhatsApp message. Anyone can ask Fergie questions there; connecting
              lets your posts go out under your name, through the same review as posts from this site.
            </p>
            <WhatsAppPairing digits={line.digits} joinMessage={line.joinMessage} providerName={line.providerName} />
          </>
        ) : (
          <p className="text-muted-foreground">The WhatsApp line isn&apos;t switched on yet.</p>
        )}
        <Link href="/ask#whatsapp" className={`${linkCls} inline-flex min-h-11 items-center self-start text-sm`}>
          How the WhatsApp line works
        </Link>
      </section>
      {posts.length > 0 && (
        <section className="flex flex-col gap-3 pt-2">
          <h2 className="text-2xl font-bold">Your posts that aren&apos;t public</h2>
          <YourPosts posts={posts} />
        </section>
      )}
    </div>
  );
}
