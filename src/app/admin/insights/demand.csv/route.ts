import { assertRole, authErrorResponse } from "@/lib/auth";
import { demandReport } from "@/lib/insights";
import { getTown } from "@/lib/town";

// The demand table as CSV, for the BIA. Admin only, like the dashboard.
export async function GET() {
  try {
    await assertRole("admin");
  } catch (err) {
    return authErrorResponse(err);
  }
  const tz = (await getTown())?.timezone ?? "America/Toronto";
  const r = await demandReport(tz);
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const head = ["need", "searches_with_no_result", "reported_missing", "separate_visits", "last_30_days", "previous_30_days", "share_from_town", "via_ai_assistant", "listed_now", "mentioned_in", ...r.weekStarts.map((w) => `week_of_${w}`)];
  const lines = r.gaps.map((g) =>
    [q(g.label), g.searches, g.reports, g.visits, g.last30, g.prev30, g.localShare.toFixed(2), g.viaAssistant, q(g.nowListed.map((b) => b.name).join("; ")), q(g.mentionedIn.map((b) => b.name).join("; ")), ...g.weekly.map((w) => w.n)].join(","),
  );
  return new Response([head.join(","), ...lines].join("\n") + "\n", {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="demand-${r.window.from}-to-${r.window.to}.csv"` },
  });
}
