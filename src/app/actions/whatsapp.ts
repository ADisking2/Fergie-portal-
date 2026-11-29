"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createPairingCode } from "@/lib/whatsapp/pairing";
import { dbStore, getCrypto, pairingReady } from "@/lib/whatsapp/server";

export type PairState = { ok: true; code: string; expiresAt: string } | { ok: false; error: string } | undefined;

// A code is made for the signed-in person only, and shown once, in this response.
// Only its hash is kept, so nobody (admins included) can look it up later.
export async function getPairingCodeAction(_prev: PairState, _form: FormData): Promise<PairState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");
  const crypto = getCrypto();
  if (!crypto || !pairingReady()) return { ok: false, error: "WhatsApp isn't set up on this site yet." };
  const r = await createPairingCode(dbStore, crypto, user.id, new Date());
  if (!r.ok) return { ok: false, error: "You've asked for 5 codes in the last hour. Please wait a while, then try again." };
  return { ok: true, code: r.code, expiresAt: r.expiresAt.toISOString() };
}

export async function disconnectWhatsAppAction() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");
  await dbStore.unlinkUser(user.id);
  revalidatePath("/account");
}
