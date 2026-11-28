"use server";

import { headers } from "next/headers";
import { deviceFrom, logActivity, missedCount } from "@/lib/businesses";
import { looksPersonal } from "@/lib/search";
import { getTown } from "@/lib/town";

export type ReportState = { done: true; others: number } | { done: false; error: string } | undefined;

// "Report missing": no account needed, nothing about the person is stored.
export async function reportMissing(_prev: ReportState, form: FormData): Promise<ReportState> {
  const query = String(form.get("query") ?? "").trim().slice(0, 120);
  if (!query) return { done: false, error: "Tell us what you were looking for." };
  if (looksPersonal(query)) return { done: false, error: "Leave out phone numbers, emails and addresses, and try again." };

  const town = await getTown();
  const others = await missedCount(query);
  await logActivity(
    { event: "report_missing", query, device: deviceFrom((await headers()).get("user-agent")) },
    town?.timezone ?? "America/Toronto",
  );
  return { done: true, others };
}
