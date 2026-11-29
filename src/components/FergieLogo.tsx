import { DoorOpen } from "lucide-react";

/** The Fergie Front Door wordmark: a dark tile with an open door, then the name. */
export function FergieLogo({
  townName,
  size = "md",
  onDark = false,
  compact = false,
}: {
  townName: string;
  size?: "sm" | "md" | "lg";
  onDark?: boolean;
  /** Show just the town name below 768px, when the header row is crowded. */
  compact?: boolean;
}) {
  const s = {
    sm: { box: "size-6 rounded-md", icon: "size-3.5", text: "text-sm" },
    md: { box: "size-8 rounded-pill", icon: "size-[18px]", text: "text-lg" },
    lg: { box: "size-10 rounded-button", icon: "size-5", text: "text-xl" },
  }[size];
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden="true" className={`flex items-center justify-center ${s.box} ${onDark ? "bg-lavender text-foreground" : "bg-primary text-primary-foreground"}`}>
        <DoorOpen className={s.icon} strokeWidth={2.5} />
      </span>
      <span className={`whitespace-nowrap font-bold tracking-[-0.02em] ${s.text} ${onDark ? "text-white" : "text-foreground"}`}>
        {townName} <span className={`${compact ? "max-md:hidden" : "max-[359px]:hidden"} ${onDark ? "text-white/70" : "text-muted-foreground"}`}>Front Door</span>
      </span>
    </span>
  );
}
