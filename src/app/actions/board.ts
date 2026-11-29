"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { BoardError, createPost, createReply, removePost, report, toggleReaction } from "@/lib/board";
import type { ActionState } from "./listing";

const str = (f: FormData, k: string) => String(f.get(k) ?? "");

async function userOrLogin(next: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

async function guard(fn: () => Promise<ActionState>): Promise<ActionState> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof BoardError) return { ok: false, errors: [err.message] };
    throw err;
  }
}

export async function createPostAction(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await userOrLogin("/board/new");
  const r = await createPost(user, {
    kind: str(form, "kind"), title: str(form, "title"), body: str(form, "body"), neighbourhood: str(form, "neighbourhood"),
  });
  if (!r.ok) return { ok: false, errors: r.errors };
  redirect(`/board/${r.id}?posted=1`);
}

export async function replyAction(_p: ActionState, form: FormData): Promise<ActionState> {
  const postId = str(form, "postId");
  const user = await userOrLogin(`/board/${postId}`);
  return guard(async () => {
    const r = await createReply(user, postId, str(form, "parentReplyId") || null, str(form, "text"));
    if (!r.ok) return { ok: false, errors: r.errors };
    revalidatePath(`/board/${postId}`);
    return { ok: true, message: "Reply posted." };
  });
}

export async function reactAction(form: FormData) {
  const postId = str(form, "postId");
  const user = await userOrLogin(`/board/${postId}`);
  try {
    await toggleReaction(user, str(form, "targetKind") === "reply" ? "reply" : "post", str(form, "targetId"), str(form, "kind"));
  } catch (err) {
    if (!(err instanceof BoardError)) throw err;
    redirect(`/board/${postId}?error=${encodeURIComponent(err.message)}`);
  }
  revalidatePath(`/board/${postId}`);
}

export async function reportAction(_p: ActionState, form: FormData): Promise<ActionState> {
  const postId = str(form, "postId");
  const user = await userOrLogin(`/board/${postId}`);
  return guard(async () => {
    const r = await report(user, str(form, "targetKind") === "reply" ? "reply" : "post", str(form, "targetId"), str(form, "reason"));
    if (!r.ok) return { ok: false, errors: [r.error] };
    revalidatePath(`/board/${postId}`);
    return { ok: true, message: r.already ? "You've already reported this. An admin will look." : "Thanks. An admin will look at it." };
  });
}

export async function removePostAction(form: FormData) {
  const postId = str(form, "postId");
  const user = await userOrLogin(`/board/${postId}`);
  try {
    await removePost(user, postId, str(form, "reason").slice(0, 300));
  } catch (err) {
    if (err instanceof BoardError) redirect("/forbidden");
    throw err;
  }
  redirect(`/admin?ok=${encodeURIComponent("Post removed from the board.")}`);
}
