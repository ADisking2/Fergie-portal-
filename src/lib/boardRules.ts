// Community board rules. Pure functions, so they're easy to test.
import { looksPersonal } from "./search";

export const POST_KINDS: Record<string, { label: string; hint: string }> = {
  lost_found: { label: "Lost & found", hint: "A lost pet, keys, a found glove…" },
  road_closure: { label: "Road closure", hint: "A blocked road, a detour, a downed tree" },
  looking_for: { label: "Looking for", hint: "Asking neighbours for a recommendation or an item" },
  help_offered: { label: "Help offered", hint: "Offering a hand, a ride, free stuff" },
  event: { label: "Event", hint: "Something happening in town" },
  general: { label: "General", hint: "Anything else for the town" },
};

export const REACTIONS: Record<string, string> = { thanks: "Thanks", helpful: "Helpful", me_too: "Me too" };
export const REPORT_REASONS: Record<string, string> = {
  spam: "Spam or a scam",
  off_topic: "Off topic",
  unkind: "Unkind or a personal attack",
  personal_info: "Shares someone's private details",
  wrong_info: "Wrong or misleading",
};

/** Requests for money or payment details: shown with a scam warning and flagged for the reviewer. */
export function mentionsMoney(text: string) {
  return /(\$\s?\d|\d\s?\$|e-?transfer|etransfer|send (me )?money|deposit|paypal|venmo|gift ?card|bitcoin|crypto|wire (me|the)|western union|reward)/i.test(text);
}

export type PostInput = { kind: string; title: string; body: string; neighbourhood: string };

export function validatePost(p: PostInput, neighbourhoods: string[]): string[] {
  const errors: string[] = [];
  if (!POST_KINDS[p.kind]) errors.push("Choose what kind of post this is.");
  if (p.title.length < 4) errors.push("Give your post a short title.");
  if (p.title.length > 100) errors.push("Keep the title under 100 characters.");
  if (p.body.length < 10) errors.push("Add a few more words to the post.");
  if (p.body.length > 1000) errors.push("Keep the post under 1,000 characters.");
  if (p.neighbourhood && !neighbourhoods.includes(p.neighbourhood)) errors.push("Choose a neighbourhood from the list.");
  if (looksPersonal(`${p.title} ${p.body}`))
    errors.push("Leave out phone numbers, emails and street addresses. Neighbours can reply to your post instead.");
  return errors;
}

export function validateReply(text: string): string[] {
  const t = text.trim();
  if (t.length < 2) return ["Write a reply first."];
  if (t.length > 600) return ["Keep replies under 600 characters."];
  if (looksPersonal(t)) return ["Leave out phone numbers, emails and street addresses."];
  return [];
}

/** "Me too" only makes sense on "looking for" posts, as in the seed. */
export function allowedReactions(target: "post" | "reply", postKind: string) {
  return target === "post" && postKind === "looking_for" ? ["thanks", "helpful", "me_too"] : ["thanks", "helpful"];
}

/** Replies are hidden for review once this many different people report them. */
export const HIDE_AFTER_REPORTS = 3;
