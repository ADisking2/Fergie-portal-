import { statusDetail, statusHeadline, type OpenStatus } from "@/lib/hours";

// The open/closed answer, styled like the sign on a shop door.
export function StatusSign({ status, size = "md" }: { status: OpenStatus; size?: "md" | "lg" }) {
  const tone =
    status.kind === "open"
      ? "border-moss bg-moss text-white"
      : status.kind === "unknown"
        ? "border-stone-300 bg-stone-100 text-ink"
        : "border-brick bg-white text-brick-dark";
  const detail = statusDetail(status);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span
        className={`inline-flex items-center rounded-md border-2 font-semibold uppercase tracking-wide ${tone} ${
          size === "lg" ? "px-3 py-1 text-base" : "px-2 py-0.5 text-sm"
        }`}
      >
        {statusHeadline(status)}
      </span>
      {detail && <span className={size === "lg" ? "text-lg text-ink" : "text-ink"}>{detail}</span>}
    </div>
  );
}
