import { statusDetail, statusHeadline, type OpenStatus } from "@/lib/hours";

const monthYear = (d: string) =>
  new Date(`${d.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-CA", { month: "short", year: "numeric", timeZone: "UTC" });

/**
 * The open/closed answer, made like the enamel sign hanging on a shop door:
 * a solid sign with a thin inset keyline, the big word on top and "back at"
 * underneath. When the hours are old, the sign itself says so (dashed keyline
 * plus a line of words), so the doubt sits right next to the answer.
 */
export function StatusSign({
  status,
  size = "md",
  staleSince = null,
}: {
  status: OpenStatus;
  size?: "md" | "lg";
  /** Date the hours were last confirmed, when that's over 90 days ago ("" if never). */
  staleSince?: string | null;
}) {
  const tone =
    status.kind === "open"
      ? "bg-moss text-white outline-white/60"
      : status.kind === "unknown"
        ? "bg-stone-100 text-ink outline-ink/35"
        : status.kind === "closed_permanently"
          ? "bg-brick-dark text-white outline-white/50"
          : "bg-ink text-stone-50 outline-stone-50/45";
  const stale = staleSince !== null && status.kind !== "unknown" && status.kind !== "closed_permanently";
  const detail = statusDetail(status);
  const lg = size === "lg";

  return (
    <div
      className={`inline-flex max-w-full flex-col self-start rounded-lg outline-[1.5px] -outline-offset-4 ${tone} ${
        stale || status.kind === "unknown" ? "outline-dashed" : "outline-solid"
      } ${lg ? "gap-0.5 px-4 py-2.5" : "px-3 py-2"}`}
    >
      <span className={`font-bold uppercase leading-tight tracking-[0.06em] ${lg ? "text-lg" : "text-sm"}`}>
        {statusHeadline(status)}
      </span>
      {detail && <span className={`font-medium leading-snug ${lg ? "text-lg" : "text-[0.9375rem]"}`}>{detail}</span>}
      {stale && (
        <span className={`leading-snug opacity-90 ${lg ? "text-base" : "text-sm"}`}>
          {staleSince ? `${lg ? "Hours last confirmed" : "Last confirmed"} ${monthYear(staleSince)}: call ahead` : "Hours never confirmed: call ahead"}
        </span>
      )}
    </div>
  );
}
