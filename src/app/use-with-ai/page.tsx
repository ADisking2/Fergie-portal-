import type { Metadata } from "next";
import Link from "next/link";
import { CopyField } from "@/components/CopyField";
import { businessDetail } from "@/lib/publicData";
import { baseUrl } from "@/lib/site";
import { getTown } from "@/lib/town";

export const metadata: Metadata = {
  title: "Use Fergie from your AI",
  description: "Connect Claude or another AI assistant to the town's own business and events data, and ask in plain words.",
};

const h2 = "text-2xl font-bold";
const step = "flex flex-col gap-2 rounded-card border border-border bg-white p-4";
const code = "block overflow-x-auto rounded-button bg-foreground px-3 py-2 font-mono text-sm text-background";

export default async function UseWithAi() {
  const [town, base] = await Promise.all([getTown(), baseUrl()]);
  const name = town?.name ?? "Fergie";
  const mcp = `${base}/mcp`;
  const sample = await businessDetail("riverside-pharmacy", base);
  const preview = sample && {
    name: sample.name,
    open_now: sample.open_now,
    status: sample.status,
    status_detail: sample.status_detail,
    today_hours: sample.today_hours,
    hours_source: sample.hours_source,
    hours_may_be_out_of_date: sample.hours_may_be_out_of_date,
    phone: sample.phone,
    page: sample.page,
  };

  return (
    <article className="flex max-w-2xl flex-col gap-7">
      <header className="flex flex-col gap-3">
        <h1 className=" text-3xl font-bold leading-tight sm:text-4xl">Ask your AI about {name}, and get the town&apos;s own answers</h1>
        <p className="text-lg">
          AI assistants often don&apos;t know small towns. They guess, or send you to the bigger town nearby. Connect yours to{" "}
          {name}&apos;s own records and it can answer from facts the town keeps up to date: who does what, whether they&apos;re open now,
          and what&apos;s on this week.
        </p>
        <p className="text-muted-foreground">It takes about two minutes. Nothing to install, no account with us, and it&apos;s free.</p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className={h2}>The address you&apos;ll need</h2>
        <CopyField value={mcp} label={`${name}'s MCP server address`} />
        <p className="text-sm text-muted-foreground">
          MCP (Model Context Protocol) is the standard way AI assistants connect to outside information. This address works with
          Claude and any other assistant that supports remote MCP servers.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className={h2}>Connect Claude</h2>
        <ol className="flex flex-col gap-3">
          <li className={step}>
            <p className="font-semibold">1. Open Claude&apos;s connector settings</p>
            <p>In Claude on the web or the desktop app, open <strong>Settings</strong>, then <strong>Connectors</strong>, and choose <strong>Add custom connector</strong>.</p>
          </li>
          <li className={step}>
            <p className="font-semibold">2. Paste the address</p>
            <p>Name it <strong>{name}</strong>, paste the address above, and choose <strong>Add</strong>. There&apos;s no sign-in step: the town&apos;s data is public.</p>
          </li>
          <li className={step}>
            <p className="font-semibold">3. Turn it on in a chat and ask</p>
            <p>In a new chat, open the tools menu and make sure <strong>{name}</strong> is switched on. Then ask a question like the ones below.</p>
          </li>
        </ol>
        <p className="text-sm text-muted-foreground">
          Custom connectors depend on your Claude plan. If you don&apos;t see the option, check Claude&apos;s help pages for your plan.
        </p>
        <details className={step}>
          <summary className="cursor-pointer font-semibold">Using Claude Code or another MCP app?</summary>
          <p>Claude Code:</p>
          <code className={code}>claude mcp add --transport http {name.toLowerCase()} {mcp}</code>
          <p>Other apps: add a remote MCP server with the address above, using the &ldquo;Streamable HTTP&rdquo; transport and no authentication.</p>
        </details>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className={h2}>Things to ask</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={step}>
            <h3 className="font-semibold">If you live here or you&apos;re visiting</h3>
            <ul className="list-disc pl-5">
              <li>&ldquo;Is the pharmacy in {name} open right now?&rdquo;</li>
              <li>&ldquo;Who fixes furnaces in {name}, and are they open Saturday?&rdquo;</li>
              <li>&ldquo;What&apos;s on in {name} this weekend that&apos;s free?&rdquo;</li>
              <li>&ldquo;Where can I get lunch downtown with a step-free entrance?&rdquo;</li>
            </ul>
          </div>
          <div className={step}>
            <h3 className="font-semibold">If you run a business</h3>
            <ul className="list-disc pl-5">
              <li>&ldquo;What does {name}&apos;s data say about my shop? Are my hours marked out of date?&rdquo;</li>
              <li>&ldquo;Which shops near mine are open on Sundays?&rdquo;</li>
              <li>&ldquo;Is there a bike repair shop in {name}?&rdquo; If not, it can tell the town people are asking.</li>
            </ul>
          </div>
        </div>
      </section>

      {preview && (
        <section className="flex flex-col gap-3">
          <h2 className={h2}>What your assistant actually gets</h2>
          <p>Here&apos;s the live answer it receives for &ldquo;is the pharmacy open?&rdquo;. Every answer says where its facts came from and how fresh they are, so your assistant can tell you when to call ahead.</p>
          <pre className="overflow-x-auto rounded-card bg-foreground p-4 font-mono text-sm leading-relaxed text-background">{JSON.stringify(preview, null, 2)}</pre>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className={h2}>Good to know</h2>
        <ul className="list-disc pl-5">
          <li>It only knows what the town has on record. If something isn&apos;t listed, it&apos;s told to say so rather than guess.</li>
          <li>&ldquo;Hours unknown&rdquo; means nobody has told the town yet, not that the place is closed.</li>
          <li>Results are in the same fair order as this website. No business pays to come first.</li>
          <li>
            We count what&apos;s asked (the words, never who asked), the same as searches on this site. See{" "}
            <Link href="/what-we-collect" className="text-plum underline underline-offset-4">what we collect</Link>.
          </li>
          <li>It can&apos;t book, buy or post anything for you. For that, follow the link it gives you.</li>
        </ul>
      </section>

      <section className="flex flex-col gap-2 border-t border-border pt-5">
        <h2 className="text-lg font-semibold">For developers</h2>
        <p>
          The same facts are available as JSON at <code className="font-mono">/api/businesses</code>, <code className="font-mono">/api/events</code> and{" "}
          <code className="font-mono">/api/categories</code>, with a site summary at{" "}
          <a href="/llms.txt" className="text-plum underline underline-offset-4">/llms.txt</a>. Business and event pages carry schema.org JSON-LD.
        </p>
      </section>
    </article>
  );
}
