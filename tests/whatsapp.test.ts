import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { makeCrypto, normalizeNumber, parseKey } from "@/lib/whatsapp/crypto";
import {
  CODE_TTL_MS,
  codeIn,
  createPairingCode,
  handleMessage,
  pair,
  splitPost,
  type LineDeps,
  type PairingStore,
} from "@/lib/whatsapp/pairing";
import { publicBase, signedUrlCandidates, twilioSignature, twiml, validTwilioSignature } from "@/lib/whatsapp/twilio";

const crypto = makeCrypto(randomBytes(32).toString("base64"))!;
const PHONE = "whatsapp:+15195550123";
const OTHER = "whatsapp:+15195550999";
const t0 = new Date("2026-11-29T15:00:00Z");
const later = (ms: number) => new Date(t0.getTime() + ms);

/** The same contract as the database store, kept in memory. */
function memoryStore(users: Record<string, string> = { u_ada: "Ada", u_ben: "Ben" }) {
  const codes: { id: number; userId: string; codeHash: string; createdAt: Date; expiresAt: Date; usedAt: Date | null }[] = [];
  const links = new Map<string, { numberEnc: string; numberHash: string }>();
  const attempts = new Map<string, { failures: number; windowStart: Date }>();
  const store: PairingStore = {
    codesCreatedSince: async (u, since) => codes.filter((c) => c.userId === u && c.createdAt >= since).length,
    retireOpenCodes: async (u, now) => {
      for (const c of codes) if (c.userId === u && !c.usedAt && c.expiresAt > now) c.expiresAt = now;
    },
    insertCode: async (r) => void codes.push({ ...r, id: codes.length + 1, usedAt: null }),
    findCode: async (h) => [...codes].reverse().find((c) => c.codeHash === h) ?? null,
    useCode: async (id, now) => {
      const c = codes.find((x) => x.id === id)!;
      if (c.usedAt) return false;
      c.usedAt = now;
      return true;
    },
    attempts: async (h) => attempts.get(h) ?? null,
    saveAttempts: async (h, failures, windowStart) => void attempts.set(h, { failures, windowStart }),
    clearAttempts: async (h) => void attempts.delete(h),
    link: async (u, numberEnc, numberHash) => {
      for (const [k, v] of links) if (v.numberHash === numberHash && k !== u) links.delete(k);
      links.set(u, { numberEnc, numberHash });
    },
    linkedUser: async (h) => [...links].find(([, v]) => v.numberHash === h)?.[0] ?? null,
    unlinkUser: async (u) => links.delete(u),
    unlinkNumber: async (h) => {
      const k = [...links].find(([, v]) => v.numberHash === h)?.[0];
      return k ? links.delete(k) : false;
    },
    displayName: async (u) => users[u] ?? null,
  };
  return { store, links, codes };
}

let mem: ReturnType<typeof memoryStore>;
let posted: { userId: string; text: string }[];
let deps: LineDeps;
beforeEach(() => {
  mem = memoryStore();
  posted = [];
  deps = {
    store: mem.store,
    crypto,
    siteUrl: "https://fergie.test",
    answer: async (q) => `answer to ${q}`,
    post: async (userId, text) => (posted.push({ userId, text }), { ok: true }),
  };
});

const codeFor = async (userId: string, at = t0) => {
  const r = await createPairingCode(mem.store, crypto, userId, at);
  if (!r.ok) throw new Error("no code");
  return r.code;
};

describe("keeping numbers safe", () => {
  it("encrypts numbers and can read them back", () => {
    const enc = crypto.encrypt("+15195550123");
    expect(enc).not.toContain("5195550123");
    expect(crypto.decrypt(enc)).toBe("+15195550123");
    expect(crypto.encrypt("+15195550123")).not.toBe(enc); // a fresh IV every time
  });
  it("hashes the same number the same way, however it's written", () => {
    expect(normalizeNumber("whatsapp:+1 (519) 555-0123")).toBe("+15195550123");
    expect(crypto.hashNumber("whatsapp:+1 519 555 0123")).toBe(crypto.hashNumber("+15195550123"));
    expect(crypto.hashNumber(PHONE)).not.toBe(crypto.hashNumber(OTHER));
  });
  it("needs a 32-byte key", () => {
    expect(parseKey("")).toBeNull();
    expect(parseKey("too-short")).toBeNull();
    expect(parseKey("ab".repeat(32))).toHaveLength(32);
    expect(makeCrypto(undefined)).toBeNull();
  });
  it("never stores the code itself", async () => {
    const code = await codeFor("u_ada");
    expect(code).toMatch(/^FERGIE-\d{6}$/);
    expect(JSON.stringify(mem.codes)).not.toContain(code.slice(7));
  });
});

describe("pairing codes", () => {
  it("links the number and replies with the account's name", async () => {
    const code = await codeFor("u_ada");
    const reply = await handleMessage(deps, PHONE, code, later(60_000));
    expect(reply).toBe("You're connected to Fergie as Ada. Send help to see what you can do.");
    expect(await mem.store.linkedUser(crypto.hashNumber(PHONE))).toBe("u_ada");
    const stored = mem.links.get("u_ada")!;
    expect(stored.numberEnc).not.toContain("5195550123");
    expect(crypto.decrypt(stored.numberEnc)).toBe("+15195550123");
  });

  it("expires after 10 minutes", async () => {
    const code = await codeFor("u_ada");
    expect((await pair(mem.store, crypto, PHONE, code, later(CODE_TTL_MS + 1000))).status).toBe("expired");
    const reply = await handleMessage(deps, PHONE, code, later(CODE_TTL_MS + 1000));
    expect(reply).toMatch(/didn't work.*get a new one from your account page: https:\/\/fergie\.test\/account/i);
    expect(await mem.store.linkedUser(crypto.hashNumber(PHONE))).toBeNull();
  });

  it("works only once", async () => {
    const code = await codeFor("u_ada");
    expect((await pair(mem.store, crypto, PHONE, code, later(1000))).status).toBe("linked");
    expect((await pair(mem.store, crypto, OTHER, code, later(2000))).status).toBe("used");
    expect(await mem.store.linkedUser(crypto.hashNumber(OTHER))).toBeNull();
  });

  it("refuses a wrong code, and only the newest code works", async () => {
    const first = await codeFor("u_ada");
    const wrong = first === "FERGIE-000000" ? "FERGIE-000001" : "FERGIE-000000";
    expect((await pair(mem.store, crypto, PHONE, wrong, later(1000))).status).toBe("wrong");
    const second = await codeFor("u_ada", later(2000));
    expect((await pair(mem.store, crypto, PHONE, first, later(3000))).status).toBe("expired");
    expect((await pair(mem.store, crypto, PHONE, second, later(4000))).status).toBe("linked");
  });

  it("locks a number out after 5 wrong codes, even with a right one", async () => {
    const code = await codeFor("u_ada");
    for (let i = 0; i < 5; i++) await pair(mem.store, crypto, PHONE, `FERGIE-${900000 + i}`, later(i * 1000));
    expect((await pair(mem.store, crypto, PHONE, code, later(9000))).status).toBe("locked");
    expect(await handleMessage(deps, PHONE, code, later(9000))).toMatch(/Too many wrong codes/);
    // Another number isn't affected, and the lock ends after an hour.
    expect((await pair(mem.store, crypto, OTHER, code, later(10_000))).status).toBe("linked");
    const fresh = await codeFor("u_ben", later(61 * 60_000));
    expect((await pair(mem.store, crypto, PHONE, fresh, later(61 * 60_000 + 1000))).status).toBe("linked");
  });

  it("allows 5 codes an hour per account", async () => {
    for (let i = 0; i < 5; i++) expect((await createPairingCode(mem.store, crypto, "u_ada", later(i * 60_000))).ok).toBe(true);
    expect(await createPairingCode(mem.store, crypto, "u_ada", later(5 * 60_000))).toEqual({ ok: false, error: "too_many" });
    expect((await createPairingCode(mem.store, crypto, "u_ada", later(61 * 60_000))).ok).toBe(true);
  });

  it("reads codes typed by hand", () => {
    expect(codeIn(" fergie 482193 ")).toBe("FERGIE-482193");
    expect(codeIn("FERGIE-482193")).toBe("FERGIE-482193");
    expect(codeIn("is fergie open")).toBeNull();
  });

  it("moves a number to the account that paired it last", async () => {
    await pair(mem.store, crypto, PHONE, await codeFor("u_ada"), later(1000));
    await pair(mem.store, crypto, PHONE, await codeFor("u_ben", later(2000)), later(3000));
    expect(await mem.store.linkedUser(crypto.hashNumber(PHONE))).toBe("u_ben");
    expect(mem.links.has("u_ada")).toBe(false);
  });
});

describe("disconnecting", () => {
  it("'disconnect' or 'stop' deletes the number and its hash", async () => {
    await handleMessage(deps, PHONE, await codeFor("u_ada"), later(1000));
    expect(await handleMessage(deps, PHONE, "Stop", later(2000))).toMatch(/^Disconnected\. Fergie has deleted your number/);
    expect(mem.links.size).toBe(0);
    expect(await handleMessage(deps, PHONE, "disconnect", later(3000))).toMatch(/isn't connected/);
  });

  it("the account page's button deletes it too", async () => {
    await handleMessage(deps, PHONE, await codeFor("u_ada"), later(1000));
    expect(await mem.store.unlinkUser("u_ada")).toBe(true);
    expect(await mem.store.linkedUser(crypto.hashNumber(PHONE))).toBeNull();
  });
});

describe("the line", () => {
  it("lets anyone ask, but only connected numbers post", async () => {
    expect(await handleMessage(deps, PHONE, "is the pharmacy open?", t0)).toBe("answer to is the pharmacy open?");
    expect(await handleMessage(deps, PHONE, "post: Lost cat near the mill", t0)).toBe("Connect your account first: https://fergie.test/account");
    expect(posted).toEqual([]);

    await handleMessage(deps, PHONE, await codeFor("u_ada"), later(1000));
    expect(await handleMessage(deps, PHONE, "Post: Lost cat near the mill. Grey tabby.", later(2000))).toMatch(/waiting for review/);
    expect(posted).toEqual([{ userId: "u_ada", text: "Lost cat near the mill. Grey tabby." }]);
  });

  it("says who you are in help once connected", async () => {
    expect(await handleMessage(deps, PHONE, "help", t0)).toMatch(/connect your account first/);
    await handleMessage(deps, PHONE, await codeFor("u_ada"), later(1000));
    expect(await handleMessage(deps, PHONE, "help", later(2000))).toMatch(/^You're connected as Ada/);
  });

  it("still answers questions when pairing isn't set up", async () => {
    const off = { ...deps, crypto: null };
    expect(await handleMessage(off, PHONE, "plumber", t0)).toBe("answer to plumber");
    expect(await handleMessage(off, PHONE, "FERGIE-123456", t0)).toMatch(/isn't switched on yet/);
  });

  it("turns a message into a title and a body", () => {
    expect(splitPost("Lost cat near the mill. Grey tabby, answers to Pip.")).toEqual({
      title: "Lost cat near the mill.",
      body: "Lost cat near the mill. Grey tabby, answers to Pip.",
    });
    expect(splitPost("x".repeat(120)).title.length).toBeLessThanOrEqual(80);
  });
});

describe("Twilio", () => {
  it("matches Twilio's documented signature example", () => {
    const params = { CallSid: "CA1234567890ABCDE", Caller: "+12349013030", Digits: "1234", From: "+12349013030", To: "+18005551212" };
    const url = "https://mycompany.com/myapp.php?foo=1&bar=2";
    expect(twilioSignature("12345", url, params)).toBe("0/KCTR6DLpKmkAf8muzZqo1nDgQ=");
    expect(validTwilioSignature("12345", url, params, "0/KCTR6DLpKmkAf8muzZqo1nDgQ=")).toBe(true);
    expect(validTwilioSignature("12345", url, { ...params, Digits: "9999" }, "0/KCTR6DLpKmkAf8muzZqo1nDgQ=")).toBe(false);
    expect(validTwilioSignature("12345", url, params, null)).toBe(false);
  });
  it("accepts Twilio's signature on the public address behind a proxy, without SITE_URL", () => {
    // Render hands the app an internal http request; Twilio signed the public https address.
    const headers = new Map([["host", "fergie.onrender.com"], ["x-forwarded-proto", "https"]]);
    const h = { get: (k: string) => headers.get(k) ?? null };
    const params = { From: "whatsapp:+15195550123", Body: "help" };
    const sig = twilioSignature("tok", "https://fergie.onrender.com/api/whatsapp", params);
    const urls = signedUrlCandidates("http://localhost:10000/api/whatsapp", h);
    expect(urls).toContain("https://fergie.onrender.com/api/whatsapp");
    expect(urls.some((u) => validTwilioSignature("tok", u, params, sig))).toBe(true);
    expect(urls.some((u) => validTwilioSignature("other-token", u, params, sig))).toBe(false);
    expect(publicBase("http://localhost:10000/api/whatsapp", h)).toBe("https://fergie.onrender.com");
    expect(publicBase("http://localhost:10000/api/whatsapp", h, "https://town.example/")).toBe("https://town.example");
  });
  it("escapes replies", () => {
    expect(twiml("Fish & <chips>")).toContain("<Message>Fish &amp; &lt;chips&gt;</Message>");
  });
});
