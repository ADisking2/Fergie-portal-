import { statusDetail, statusHeadline, type OpenStatus } from "@/lib/hours";
import { pill } from "@/lib/ui";

const monthYear = (d: string) =>
  new Date(`${d.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-CA", { month: "short", year: "numeric", timeZone: "UTC" });

/**
 * The open/closed answer as a row of pills: the state (green open, red closed,
 * grey unknown), when it changes (purple), and, when the hours are old, a cream
 * "may be out of date" pill right beside them, so the doubt sits with the answer.
 * Always words, never colour alone.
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
  const state = status.kind === "open" ? pill.open : status.kind === "unknown" ? pill.unknown : pill.closed;
  const stale = staleSince !== null && status.kind !== "unknown" && status.kind !== "closed_permanently";
  const detail = statusDetail(status);
  const big = size === "lg" ? "px-3 py-1 text-base" : "";

  return (
    <p className="flex flex-wrap items-center gap-1.5">
      <span className={`${pill.base} ${state} ${big}`}>{statusHeadline(status)}</span>
      {detail && <span className={`${pill.base} ${status.kind === "unknown" ? pill.unknown : pill.when} ${big}`}>{detail}</span>}
      {stale && (
        <span className={`${pill.base} ${pill.stale} ${big}`}>
          {staleSince ? `May be out of date: checked ${monthYear(staleSince)}` : "May be out of date: never checked"}
        </span>
      )}
    </p>
  );
}
