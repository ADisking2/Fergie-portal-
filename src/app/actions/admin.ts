"use server";

import { redirect } from "next/navigation";
import { getCurrentUser, hasRole } from "@/lib/auth";
import { NotAllowed, decideBoardPost, decideQueueItem, type Decision } from "@/lib/moderation";

const KIND_WORDS: Record<string, string> = {
  claim: "claim", edit: "edit", correction_flag: "flag", removal_request: "closure report", event: "event",
  creator_work: "creator's work", reported_reply: "reported reply", reported_post: "reported post",
  new_business: "new business", new_event: "new event",
};

function back(msg: string, tone: "ok" | "error" = "ok"): never {
  redirect(`/admin?${tone}=${encodeURIComponent(msg)}`);
}

// One action per button. A form's submit button doesn't reliably send its own
// name and value with a server action, so the decision is never read from the form.
export async function approveAction(form: FormData) {
  return decide(form, "approve");
}
export async function rejectAction(form: FormData) {
  return decide(form, "reject");
}

// Admin only, checked here on the server for every decision.
async function decide(form: FormData, decision: Decision) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (!hasRole(user, "admin")) redirect("/forbidden");

  const target = String(form.get("target") ?? "");
  const id = String(form.get("id") ?? "");
  const note = String(form.get("note") ?? "").trim().slice(0, 300);

  let msg: string;
  try {
    if (target === "post") {
      const r = await decideBoardPost(user, id, decision, note);
      if (!r.ok) back(r.error, "error");
      msg = `Post “${r.title}” ${decision === "approve" ? "approved and public" : "rejected"}.`;
    } else {
      const r = await decideQueueItem(user, id, decision, note);
      if (!r.ok) back(r.error, "error");
      if (r.created) msg = `“${r.businessName}” is now ${r.created.kind === "business" ? "in the directory" : "on the events page"}.`;
      else if (r.kind === "new_business" || r.kind === "new_event") msg = `${KIND_WORDS[r.kind]} “${r.businessName}”: ${r.status}.`;
      else msg = `${KIND_WORDS[r.kind] ?? r.kind}${r.businessName ? ` for ${r.businessName}` : ""}: ${r.status}.`;
      msg = msg.charAt(0).toUpperCase() + msg.slice(1);
    }
  } catch (err) {
    if (err instanceof NotAllowed) back(err.message, "error");
    throw err;
  }
  back(msg);
}
