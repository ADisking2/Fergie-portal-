import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HoursFreshness } from "@/components/BusinessCard";
import { ContactButtons } from "@/components/ContactButtons";
import { StatusSign } from "@/components/StatusSign";
import { deviceFrom, getBusiness, getBusinessUpdates, isRealVisit, logActivity } from "@/lib/businesses";
import { describeSource, formatDate, sourceFor, sourceName, staleHoursSince, type Source } from "@/lib/facts";
import {
  DAY_NAMES,
  WEEK_ORDER,
  addDays,
  dayKeyOf,
  formatRanges,
  localNow,
  openStatus,
  scheduleFor,
  statusLine,
  type HoursException,
  type Seasonal,
  type WeeklyHours,
} from "@/lib/hours";
import { directionsUrl } from "@/lib/links";
import { JsonLd } from "@/components/JsonLd";
import { getCurrentUser } from "@/lib/auth";
import { breadcrumbJsonLd, businessJsonLd } from "@/lib/jsonld";
import { baseUrl } from "@/lib/site";
import { listingAccess } from "@/lib/moderation";
import { getTown } from "@/lib/town";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const row = await getBusiness(id);
  if (!row) return { title: "Not found" };
  const town = await getTown();
  const b = row.business;
  const status = statusLine(openStatus(b, town?.timezone ?? "America/Toronto"));
  const description = [b.subcategory, b.street, b.description].filter(Boolean).join(" · ");
  return {
    title: b.name,
    description,
    openGraph: { title: `${b.name}, ${town?.name ?? ""}`, description: `${status.replace(/\.$/, "")}. ${description}`, type: "website" },
    twitter: { card: "summary", title: b.name, description },
  };
}

const ATTR_LABELS: Record<string, string> = {
  wheelchair: "Wheelchair access",
  toilets_wheelchair: "Accessible washroom",
  changing_table: "Changing table",
  level: "Level",
  parking: "Parking",
  indoor_seating: "Indoor seating",
  outdoor_seating: "Outdoor seating",
  outdoor_seating_seasonal: "Outdoor seating (seasonal)",
  takeaway: "Takeout",
  delivery: "Delivery",
  drive_through: "Drive-through",
  reservation: "Reservations",
  internet_access: "Wi-Fi",
  dog: "Dogs",
  smoking: "Smoking",
  air_conditioning: "Air conditioning",
  diet: "Diet options",
  kid_friendly: "Kid-friendly",
  second_hand: "Second-hand",
  organic: "Organic",
};

const LANGS: Record<string, string> = {
  en: "English", fr: "French", pa: "Punjabi", hi: "Hindi", de: "German", pdc: "Pennsylvania German", es: "Spanish",
  pt: "Portuguese", it: "Italian", nl: "Dutch", zh: "Chinese", ar: "Arabic", tl: "Tagalog", uk: "Ukrainian", pl: "Polish",
  vi: "Vietnamese", ko: "Korean", gd: "Scottish Gaelic", ur: "Urdu",
};

const actionPrimary = "inline-flex min-h-11 items-center rounded-button bg-lavender px-4 font-semibold text-white hover:bg-lavender-hover";
const actionQuiet = "inline-flex min-h-11 items-center rounded-button border-2 border-border px-4 font-medium text-foreground hover:border-lavender hover:text-plum";

const words = (v: string) => v.replace(/_/g, " ");

function attrValue(v: unknown): string {
  if (v === true) return "Yes";
  if (v === false) return "No";
  if (Array.isArray(v)) return v.map((x) => words(String(x))).join(", ");
  if (v && typeof v === "object")
    return Object.entries(v as Record<string, unknown>)
      .map(([k, x]) => `${words(k)}: ${attrValue(x).toLowerCase()}`)
      .join(", ");
  const s = words(String(v));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function SourceLine({ src, fallback = "No source recorded for this." }: { src: Source | null; fallback?: string }) {
  return <p className="text-sm text-muted-foreground">{src ? `Source: ${describeSource(src)}` : fallback}</p>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t border-border pt-5">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function BusinessPage({ params }: Props) {
  const { id } = await params;
  const row = await getBusiness(id);
  if (!row) notFound();
  const { business: b, categoryName } = row;
  const town = await getTown();
  const tz = town?.timezone ?? "America/Toronto";
  const townName = town?.name ?? "Fergie";
  const now = new Date();
  const status = openStatus(b, tz, now);
  const today = localNow(now, tz).date;
  const todayKey = dayKeyOf(today);
  const [updates, user] = await Promise.all([getBusinessUpdates(b.id), getCurrentUser()]);
  const access = await listingAccess(user, b.id);

  const h = await headers();
  if (isRealVisit(h)) await logActivity({ event: "page_view", businessId: b.id, device: deviceFrom(h.get("user-agent")) }, tz);

  const hours = b.hours as WeeklyHours | null;
  const seasonal = b.seasonal as Seasonal | null;
  const exceptions = ((b.hoursExceptions as HoursException[]) ?? []).filter(
    (e) => e.date >= today && e.date <= addDays(today, 60),
  );
  const deals = ((b.deals as { text: string; url: string | null; starts: string; ends: string }[]) ?? []).filter(
    (d) => d.starts <= today && d.ends >= today,
  );
  const owner = b.ownerContent as { text: string; edited: string; edited_by: string } | null;
  const attrs = (b.attributes as Record<string, unknown> | null) ?? {};
  const attrEntries = Object.entries(attrs).filter(([k]) => ATTR_LABELS[k] && k !== "wheelchair");
  const sources = (b.sources as Source[]) ?? [];
  const contactSrc = sourceFor(b.sources, "phone") ?? sourceFor(b.sources, "address");
  const closedForGood = b.status === "closed";
  const hood = ((town?.neighbourhoods as { id: string; name: string }[] | null) ?? []).find((n) => n.id === b.neighbourhood)?.name;

  const base = await baseUrl();
  const ld = businessJsonLd({ ...b, categoryName }, { base, townName, province: b.province ?? "ON", today });

  return (
    <article className="flex flex-col gap-6">
      <JsonLd data={ld} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", url: `${base}/directory` },
          { name: categoryName, url: `${base}/directory?category=${b.category}` },
          { name: b.name, url: `${base}/business/${b.id}` },
        ])}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/directory" className="underline underline-offset-4 hover:text-foreground">Directory</Link>
        {" / "}
        <Link href={`/directory?category=${b.category}`} className="underline underline-offset-4 hover:text-foreground">{categoryName}</Link>
      </nav>

      {/* The answer: what it is, open or not, and how to get there. */}
      <header className="flex flex-col gap-3">
        <div>
          <h1 className=" text-3xl font-bold leading-tight sm:text-4xl">{b.name}</h1>
          <p className="text-lg text-muted-foreground">
            {b.subcategory ?? categoryName}
            {hood ? ` · ${hood}` : ""}
          </p>
        </div>

        {closedForGood && (
          <p role="status" className="rounded-card border-2 border-danger/40 bg-danger/10 p-4 font-semibold text-danger-ink">
            This business has closed for good.{b.dataNote ? ` ${b.dataNote}` : ""}
          </p>
        )}

        {!closedForGood && <StatusSign status={status} size="lg" staleSince={staleHoursSince(b.sources, b.hours)} />}
        {hours && !closedForGood && (
          <p className="text-lg">
            <span className="font-semibold">Today:</span>{" "}
            {(() => {
              const s = scheduleFor(b, today);
              if (s.kind === "open") return `${formatRanges(s.ranges)}${s.note ? ` (${s.note})` : ""}`;
              if (s.kind === "closed")
                return s.reason === "season" ? "Closed for the season" : `Closed${s.note ? ` (${s.note})` : ""}`;
              return "Hours unknown";
            })()}
          </p>
        )}
        {!closedForGood && <HoursFreshness b={b} />}

        <ContactButtons
          businessId={b.id}
          phone={b.phone}
          website={b.website}
          bookingUrl={b.bookingUrl}
          directions={directionsUrl({ ...b, name: b.name }, townName)}
          closedForGood={closedForGood}
          size="lg"
        />
      </header>

      <Section title="Where and how to reach them">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {b.street && (<><dt className="font-medium">Address</dt><dd>{b.street}, {b.townName ?? townName}, {b.province ?? "ON"}</dd></>)}
          {b.phone && (<><dt className="font-medium">Phone</dt><dd><a href={`tel:${b.phone}`} className="text-plum underline underline-offset-4">{b.phone.replace(/^\+1-/, "")}</a></dd></>)}
          {b.website && (<><dt className="font-medium">Website</dt><dd className="break-all"><a href={b.website} rel="noopener" className="text-plum underline underline-offset-4">{b.website.replace(/^https?:\/\//, "")}</a></dd></>)}
          {b.areaServed && (<><dt className="font-medium">Serves</dt><dd>{b.areaServed}</dd></>)}
        </dl>
        <SourceLine src={contactSrc} />
        {b.lat != null && <p className="text-sm text-muted-foreground">Directions use an approximate map spot, so check the address when you get close.</p>}
      </Section>

      <Section title="Hours">
        {closedForGood ? (
          <p>Permanently closed.</p>
        ) : hours ? (
          <>
            <table className="w-full max-w-md text-left">
              <tbody>
                {WEEK_ORDER.map((d) => {
                  const r = hours[d] ?? [];
                  const isToday = d === todayKey;
                  return (
                    <tr key={d} className={isToday ? "bg-muted font-semibold" : ""}>
                      <th scope="row" className="py-1 pr-4 pl-2 font-medium">
                        {DAY_NAMES[d]}{isToday ? " (today)" : ""}
                      </th>
                      <td className="py-1 pr-2">{r.length ? formatRanges(r) : "Closed"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {b.hoursNote && <p>{b.hoursNote}</p>}
          </>
        ) : (
          <p className="font-semibold">{b.hoursNote ? `${b.hoursNote}. Hours aren't listed: call ahead.` : "Hours unknown. Call ahead to check."}</p>
        )}
        {seasonal && !closedForGood && (
          <p>Open seasonally, {formatDate(`2026-${seasonal.open_from}`).replace(/, \d{4}$/, "")} to {formatDate(`2026-${seasonal.open_to}`).replace(/, \d{4}$/, "")}.</p>
        )}
        {exceptions.length > 0 && !closedForGood && (
          <div>
            <h3 className="font-semibold">Coming up</h3>
            <ul className="list-disc pl-5">
              {exceptions.map((e) => (
                <li key={e.date}>
                  {formatDate(e.date)}: {e.closed ? "Closed" : e.hours ? formatRanges(e.hours) : ""}
                  {e.note ? ` (${e.note})` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
        {(hours || sourceFor(b.sources, "hours")) && <SourceLine src={sourceFor(b.sources, "hours")} />}
      </Section>

      {(b.description || owner) && (
        <Section title="What they do">
          {b.description && (
            <>
              <p className="max-w-prose">{b.description}</p>
              <SourceLine src={sourceFor(b.sources, "description")} fallback="Source: the listing (no separate source recorded)." />
            </>
          )}
          {owner && (
            <div className="mt-2 flex flex-col gap-1 rounded-card bg-muted p-4">
              <h3 className="font-semibold">In the owner&apos;s words</h3>
              <p className="max-w-prose">{owner.text}</p>
              <p className="text-sm text-muted-foreground">Written by the verified owner, {formatDate(owner.edited)}.</p>
            </div>
          )}
        </Section>
      )}

      {deals.length > 0 && (
        <Section title="Deals">
          <ul className="flex flex-col gap-2">
            {deals.map((d) => (
              <li key={d.text} className="rounded-card border border-success/40 bg-success/5 p-3">
                <p>{d.text}</p>
                <p className="text-sm text-muted-foreground">
                  Until {formatDate(d.ends)}
                  {d.url && (<> · <a href={d.url} rel="noopener" className="text-plum underline underline-offset-4">Details</a></>)}
                </p>
              </li>
            ))}
          </ul>
          <SourceLine src={sourceFor(b.sources, "deals")} />
        </Section>
      )}

      {updates.length > 0 && (
        <Section title="News from the business">
          <ul className="flex flex-col gap-2">
            {updates.map((u) => (
              <li key={u.id}>
                <p>{u.text}</p>
                <p className="text-sm text-muted-foreground">Posted by the owner, {formatDate(u.created)}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Getting in and good to know">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="font-medium">{ATTR_LABELS.wheelchair}</dt>
          <dd>
            {attrs.wheelchair ? attrValue(attrs.wheelchair) : "Unknown"}
            {typeof attrs.wheelchair_note === "string" ? `. ${attrs.wheelchair_note}` : ""}
          </dd>
          {attrEntries.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="font-medium">{ATTR_LABELS[k]}</dt>
              <dd>{attrValue(v)}</dd>
            </div>
          ))}
          {b.payment?.length ? (<><dt className="font-medium">Payment</dt><dd>{b.payment.map(words).join(", ")}</dd></>) : null}
          {b.languages?.length ? (<><dt className="font-medium">Languages</dt><dd>{b.languages.map((l) => LANGS[l] ?? l).join(", ")}</dd></>) : null}
          {b.priceLevel && (<><dt className="font-medium">Price</dt><dd>{b.priceLevel}</dd></>)}
          {b.acceptingNewPatients !== null && (<><dt className="font-medium">New patients</dt><dd>{b.acceptingNewPatients ? "Accepting" : "Not accepting"}</dd></>)}
          {(b.credentials as string[]).length > 0 && (<><dt className="font-medium">Credentials</dt><dd>{(b.credentials as string[]).join("; ")}</dd></>)}
          {b.foundedYear && (<><dt className="font-medium">Since</dt><dd>{b.foundedYear}</dd></>)}
        </dl>
        <p className="text-sm text-muted-foreground">
          {typeof attrs.attributes_source === "string" && typeof attrs.attributes_as_of === "string"
            ? `Access and premises details: ${sourceName(attrs.attributes_source)}, ${formatDate(attrs.attributes_as_of)}. `
            : ""}
          Missing details mean nobody has told us yet.
        </p>
      </Section>

      <section className="flex flex-col gap-3 rounded-card border-2 border-border bg-white p-4">
        {access.isOwner ? (
          <>
            <h2 className="text-lg font-semibold">You&apos;re the verified owner</h2>
            <p className="text-muted-foreground">Your changes go live right away.</p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/business/${b.id}/edit`} className={actionPrimary}>Edit listing</Link>
              <Link href="/owner" className={actionQuiet}>Your dashboard</Link>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-lg font-semibold">Help keep this listing right</h2>
            <div className="flex flex-wrap gap-2">
              <Link href={`/business/${b.id}/edit`} prefetch={false} className={actionQuiet}>
                {access.isAdmin ? "Edit listing" : "Suggest an edit"}
              </Link>
              <Link href={`/business/${b.id}/flag`} prefetch={false} className={actionQuiet}>Flag a mistake</Link>
              {b.claimStatus !== "verified" && !access.pendingClaim && (
                <Link href={`/business/${b.id}/claim`} prefetch={false} className={actionQuiet}>Is this your business? Claim it</Link>
              )}
            </div>
            {access.pendingClaim && <p className="text-muted-foreground">Your claim on this business is waiting for an admin.</p>}
            {!user && <p className="text-sm text-muted-foreground">You&apos;ll be asked to sign in first. Suggestions and flags are checked by an admin.</p>}
          </>
        )}
      </section>

      <Section title="Where these facts come from">
        <ul className="flex flex-col gap-1">
          {sources.map((s, i) => (
            <li key={i}>
              <span className="font-medium">{sourceName(s.source)}</span>, {formatDate(s.as_of)}: {s.fields.map(words).join(", ")}
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          Listing last updated {b.lastUpdated ? formatDate(b.lastUpdated) : "on an unknown date"}.{" "}
          {b.claimStatus === "verified" ? "Claimed and verified by the owner." : "Not yet claimed by its owner."}
        </p>
      </Section>
    </article>
  );
}
