import { describe, expect, it } from "vitest";
import { allowedReactions, mentionsMoney, validatePost, validateReply } from "@/lib/boardRules";

const hoods = ["downtown", "mill-flats"];

describe("validatePost", () => {
  it("accepts a normal lost-dog post", () => {
    expect(validatePost({ kind: "lost_found", title: "Lost dog near the river", body: "Small tan terrier, red collar.", neighbourhood: "downtown" }, hoods)).toEqual([]);
  });
  it("refuses phone numbers and addresses in posts", () => {
    const e = validatePost({ kind: "general", title: "Call me", body: "Ring 519 555 0123 or come to 12 River Road", neighbourhood: "" }, hoods);
    expect(e.join(" ")).toMatch(/phone numbers/);
  });
  it("needs a kind and real text", () => {
    expect(validatePost({ kind: "nope", title: "a", body: "b", neighbourhood: "nowhere" }, hoods)).toHaveLength(4);
  });
});

describe("mentionsMoney", () => {
  it("spots payment requests", () => {
    for (const t of ["Send $50 by e-transfer", "Reward offered", "pay with a gift card"]) expect(mentionsMoney(t), t).toBe(true);
    expect(mentionsMoney("Lost dog near the river")).toBe(false);
  });
});

describe("replies and reactions", () => {
  it("blocks private details in replies", () => {
    expect(validateReply("email me at jo@example.com")).toHaveLength(1);
    expect(validateReply("Saw it by the mill this morning")).toEqual([]);
  });
  it("only allows 'me too' on looking-for posts", () => {
    expect(allowedReactions("post", "looking_for")).toContain("me_too");
    expect(allowedReactions("post", "lost_found")).not.toContain("me_too");
    expect(allowedReactions("reply", "looking_for")).not.toContain("me_too");
  });
});
