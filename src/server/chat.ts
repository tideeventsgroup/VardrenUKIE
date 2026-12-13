import "server-only";
import { z } from "zod";
import { HttpError } from "./auth-session";
import { can, requireCapability, audit, type Context } from "./context";
import { sendPush } from "./push";
import { sendSignal, chatTopic, type Target } from "./chat-signal";
import { staffMayRead, staffMayPost, presentMessage, sendProblem, visibleToViewer, type ChatChannelRow, type MessageRow, type StaffReader } from "@/domain/chat";

/* The chat tables are newer than the generated database types, so queries here are loosely typed and every result is checked. */
type Result<T = unknown> = PromiseLike<{ data: T; error: { message: string } | null }>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Query = any;
type Db = { from(table: string): Query; rpc(name: string, args: Record<string, unknown>): Result };
const dbOf = (ctx: Context) => ctx.db as unknown as Db;
const lead = (ctx: Context) => can(ctx, "ops.supervise") || can(ctx, "command");
const fail = (error: { message: string } | null, message = "The message system could not complete that. Try again.") => { if (error) throw new HttpError(409, message); };

const id = z.uuid();

function ensureEnabled(ctx: Context) {
  requireCapability(ctx, "ops.core");
  if (ctx.settings.disabledApps.includes("comms")) throw new HttpError(403, "Communications are disabled.");
}

async function staffReader(ctx: Context, channel: ChatChannelRow): Promise<StaffReader & { memberRole?: string }> {
  let isMember = false, memberRole: string | undefined;
  if (channel.access === "members") {
    const { data, error } = await dbOf(ctx).from("chat_members").select("role").eq("channel_id", channel.id).eq("user_id", ctx.user.id).is("left_at", null).maybeSingle();
    fail(error);
    isMember = Boolean(data); memberRole = data?.role;
  }
  return { isMember, memberRole, supervisor: can(ctx, "ops.supervise"), command: can(ctx, "command"), permittedSites: ctx.sites.map((site) => site.id) };
}

async function readableChannel(ctx: Context, channelId: string) {
  const { data, error } = await dbOf(ctx).from("chat_channels").select("*").eq("id", channelId).eq("organization_id", ctx.organization.id).maybeSingle();
  fail(error);
  const channel = data as ChatChannelRow | null;
  if (!channel) throw new HttpError(404, "Channel not found.");
  const reader = await staffReader(ctx, channel);
  if (!staffMayRead(channel, reader)) throw new HttpError(403, "This channel is restricted.");
  return { channel, reader };
}

/** Staff who should be told about a change in this channel. Restricted channels only reach supervisors, control and admins. */
async function audience(ctx: Context, channel: ChatChannelRow): Promise<string[]> {
  if (channel.access === "members") {
    const { data, error } = await dbOf(ctx).from("chat_members").select("user_id").eq("channel_id", channel.id).eq("member_kind", "staff").is("left_at", null);
    fail(error);
    return ((data ?? []) as { user_id: string }[]).map((row) => row.user_id);
  }
  const { data, error } = await dbOf(ctx).from("organization_members").select("user_id,role,site_ids").eq("organization_id", ctx.organization.id).eq("disabled", false);
  fail(error);
  return ((data ?? []) as { user_id: string; role: string; site_ids: string[] | null }[])
    .filter((member) => (!channel.restricted || ["admin", "supervisor", "controller"].includes(member.role)) && (channel.access !== "site" || !member.site_ids?.length || (channel.site_id !== null && member.site_ids.includes(channel.site_id))))
    .map((member) => member.user_id);
}

async function clientAudience(ctx: Context, channelId: string): Promise<string[]> {
  const { data, error } = await dbOf(ctx).from("chat_members").select("client_id").eq("channel_id", channelId).eq("member_kind", "client").is("left_at", null);
  fail(error);
  return ((data ?? []) as { client_id: string }[]).map((row) => row.client_id);
}

async function notify(ctx: Context, channel: ChatChannelRow, payload: { c: string; s: number; m?: string }, opts: { clientsToo: boolean }) {
  try {
    const staff = await audience(ctx, channel);
    const targets: Target[] = staff.map((userId) => ({ kind: "staff", id: userId }));
    if (opts.clientsToo) for (const clientId of await clientAudience(ctx, channel.id)) targets.push({ kind: "client", id: clientId });
    await sendSignal(ctx.organization.id, targets, payload);
  } catch (error) { console.error("Chat signal failed", error instanceof Error ? error.message : "Unknown error"); }
}

async function advanceRead(ctx: Context, channelId: string, seq: number) {
  const db = dbOf(ctx);
  const { data, error } = await db.from("chat_reads").update({ read_seq: seq, updated_at: new Date().toISOString() }).eq("channel_id", channelId).eq("user_id", ctx.user.id).lt("read_seq", seq).select("read_seq");
  fail(error);
  if ((data ?? []).length) return;
  const { error: insertError } = await db.from("chat_reads").insert({ channel_id: channelId, member_kind: "staff", user_id: ctx.user.id, read_seq: seq });
  if (insertError && !/duplicate|unique/i.test(insertError.message)) fail(insertError);
}

/** Loads everything needed to show a set of messages to one reader. */
async function present(ctx: Context, rows: MessageRow[]) {
  const db = dbOf(ctx);
  const ids = rows.map((row) => row.id);
  const userIds = [...new Set(rows.flatMap((row) => [row.sender_user_id, ...row.mentions]).filter((value): value is string => Boolean(value)))];
  const clientIds = [...new Set(rows.map((row) => row.sender_client_id).filter((value): value is string => Boolean(value)))];
  const [people, clients, edits, reactions, pins] = await Promise.all([
    userIds.length ? db.from("profiles").select("id,full_name").in("id", userIds) : { data: [], error: null },
    clientIds.length ? db.from("chat_clients").select("id,name").in("id", clientIds) : { data: [], error: null },
    ids.length ? db.from("chat_message_revisions").select("message_id,revision,body").eq("change", "edit").in("message_id", ids).order("revision", { ascending: false }) : { data: [], error: null },
    ids.length ? db.from("chat_reactions").select("message_id,user_id,emoji").is("removed_at", null).in("message_id", ids) : { data: [], error: null },
    ids.length ? db.from("chat_pins").select("message_id").is("unpinned_at", null).in("message_id", ids) : { data: [], error: null },
  ]) as { data: Record<string, string>[] | null; error: { message: string } | null }[];
  for (const part of [people, clients, edits, reactions, pins]) fail(part.error);
  const names = new Map((people.data ?? []).map((row) => [row.id, row.full_name]));
  const latestEdit = new Map<string, string>();
  for (const row of edits.data ?? []) if (!latestEdit.has(row.message_id) && row.body) latestEdit.set(row.message_id, row.body);
  const grouped = new Map<string, Map<string, string[]>>();
  for (const row of reactions.data ?? []) {
    const perMessage = grouped.get(row.message_id) ?? new Map<string, string[]>();
    perMessage.set(row.emoji, [...(perMessage.get(row.emoji) ?? []), row.user_id]);
    grouped.set(row.message_id, perMessage);
  }
  const reactionMap = new Map([...grouped].map(([messageId, perMessage]) => [messageId, [...perMessage].map(([emoji, by]) => ({ emoji, by }))]));
  const context = {
    viewer: { kind: "staff" as const, id: ctx.user.id }, names,
    clientNames: new Map((clients.data ?? []).map((row) => [row.id, row.name])), latestEdit, reactions: reactionMap, pinned: new Set((pins.data ?? []).map((row) => row.message_id)),
  };
  return rows.filter((row) => visibleToViewer(row, context.viewer)).map((row) => presentMessage(row, context));
}

async function requireMessage(ctx: Context, messageId: string) {
  const { data, error } = await dbOf(ctx).from("chat_messages").select("*").eq("id", messageId).eq("organization_id", ctx.organization.id).maybeSingle();
  fail(error);
  if (!data) throw new HttpError(404, "Message not found.");
  const loaded = await readableChannel(ctx, (data as MessageRow & { channel_id: string }).channel_id);
  return { message: data as MessageRow & { channel_id: string }, ...loaded };
}

export async function chatAction(ctx: Context, action: string, input: unknown): Promise<unknown> {
  ensureEnabled(ctx);
  const db = dbOf(ctx);
  switch (action) {
    case "chat.topic": return { topic: chatTopic(ctx.organization.id, { kind: "staff", id: ctx.user.id }), live: chatTopic(ctx.organization.id, { kind: "staff", id: ctx.user.id }) !== null };

    case "chat.channels": {
      const [{ data: channels, error }, { data: memberships, error: memberError }, { data: reads, error: readError }] = await Promise.all([
        db.from("chat_channels").select("*").eq("organization_id", ctx.organization.id).is("archived_at", null).order("created_at"),
        db.from("chat_members").select("channel_id,role").eq("user_id", ctx.user.id).is("left_at", null),
        db.from("chat_reads").select("channel_id,read_seq").eq("user_id", ctx.user.id),
      ]);
      fail(error); fail(memberError); fail(readError);
      const memberOf = new Map(((memberships ?? []) as { channel_id: string; role: string }[]).map((row) => [row.channel_id, row.role]));
      const readAt = new Map(((reads ?? []) as { channel_id: string; read_seq: number }[]).map((row) => [row.channel_id, row.read_seq]));
      const base = { supervisor: can(ctx, "ops.supervise"), command: can(ctx, "command"), permittedSites: ctx.sites.map((site) => site.id) };
      return ((channels ?? []) as (ChatChannelRow & { incident_ref: string | null })[])
        .filter((channel) => staffMayRead(channel, { ...base, isMember: memberOf.has(channel.id), memberRole: memberOf.get(channel.id) }))
        .map((channel) => {
          const readSeq = readAt.get(channel.id) ?? 0;
          return {
            id: channel.id, kind: channel.kind, name: channel.name, access: channel.access, siteId: channel.site_id, incidentRef: channel.incident_ref,
            restricted: channel.restricted, canPost: staffMayPost(channel, { ...base, isMember: memberOf.has(channel.id), memberRole: memberOf.get(channel.id) }),
            lastSeq: channel.last_seq, readSeq, unread: Math.max(0, channel.last_seq - readSeq),
          };
        });
    }

    case "chat.since": {
      const body = z.object({ channelId: id, afterSeq: z.number().int().min(0).optional(), beforeSeq: z.number().int().min(1).optional(), limit: z.number().int().min(1).max(200).default(100) }).parse(input);
      const { channel } = await readableChannel(ctx, body.channelId);
      let query = db.from("chat_messages").select("*").eq("channel_id", channel.id);
      const forward = body.afterSeq !== undefined;
      if (forward) query = query.gt("seq", body.afterSeq).order("seq", { ascending: true });
      else query = (body.beforeSeq ? query.lt("seq", body.beforeSeq) : query).order("seq", { ascending: false });
      const { data, error } = await query.limit(body.limit + 1);
      fail(error);
      let rows = (data ?? []) as MessageRow[];
      const hasMore = rows.length > body.limit;
      rows = rows.slice(0, body.limit);
      if (!forward) rows.reverse();
      return { lastSeq: channel.last_seq, hasMore, messages: await present(ctx, rows) };
    }

    case "chat.message": {
      const body = z.object({ messageId: id }).parse(input);
      const { message } = await requireMessage(ctx, body.messageId);
      return (await present(ctx, [message]))[0] ?? null;
    }

    case "chat.send": {
      const body = z.object({
        channelId: id, clientMsgId: id, body: z.string().trim().min(1).max(8000),
        kind: z.enum(["message", "broadcast", "status"]).default("message"), priority: z.enum(["normal", "urgent", "critical"]).default("normal"),
        replyTo: id.optional(), mentions: z.array(id).max(30).default([]), visibility: z.enum(["internal", "shared"]).default("internal"),
      }).parse(input);
      const { channel, reader } = await readableChannel(ctx, body.channelId);
      if (!staffMayPost(channel, reader)) throw new HttpError(403, "You cannot post in this channel.");
      const problem = sendProblem(body, lead(ctx));
      if (problem) throw new HttpError(403, problem);
      let mentions: string[] = [];
      if (body.mentions.length) {
        const { data, error } = await db.from("organization_members").select("user_id").eq("organization_id", ctx.organization.id).eq("disabled", false).in("user_id", body.mentions);
        fail(error);
        mentions = ((data ?? []) as { user_id: string }[]).map((row) => row.user_id);
      }
      const { data, error } = await db.rpc("chat_post", {
        p_organization_id: ctx.organization.id, p_channel_id: channel.id, p_sender_kind: "staff", p_user_id: ctx.user.id, p_client_id: null, p_body: body.body,
        p_kind: body.kind, p_priority: body.priority, p_reply_to: body.replyTo ?? null, p_mentions: mentions, p_file: null, p_visibility: body.visibility,
        p_client_msg_id: body.clientMsgId, p_may_post_restricted: lead(ctx),
      });
      if (error) throw new HttpError(/unavailable|membership/i.test(error.message) ? 403 : 409, /unavailable|membership/i.test(error.message) ? "You cannot post in this channel." : "The message could not be sent. Try again.");
      const result = data as { id: string; seq: number; created_at: string; duplicate: boolean };
      await advanceRead(ctx, channel.id, result.seq);
      if (!result.duplicate) {
        await notify(ctx, channel, { c: channel.id, s: result.seq }, { clientsToo: body.visibility === "shared" });
        try {
          if (body.priority !== "normal" || body.kind === "broadcast" || mentions.length) {
            const everyone = (await audience(ctx, channel)).filter((userId) => userId !== ctx.user.id);
            const targets = body.priority !== "normal" || body.kind === "broadcast" ? everyone : mentions.filter((userId) => everyone.includes(userId));
            await sendPush(ctx.db, ctx.organization.id, targets, body.kind === "broadcast" ? "Broadcast" : body.priority === "critical" ? "Critical message" : body.priority === "urgent" ? "Urgent message" : "You were mentioned", body.priority === "critical");
          }
        } catch (error) { console.error("Chat push failed", error instanceof Error ? error.message : "Unknown error"); }
      }
      return { id: result.id, seq: result.seq, at: result.created_at, duplicate: result.duplicate };
    }

    case "chat.read": {
      const body = z.object({ channelId: id, seq: z.number().int().min(0) }).parse(input);
      const { channel } = await readableChannel(ctx, body.channelId);
      const seq = Math.min(body.seq, channel.last_seq);
      if (seq > 0) await advanceRead(ctx, channel.id, seq);
      return { readSeq: seq };
    }

    case "chat.react": {
      const body = z.object({ messageId: id, emoji: z.string().min(1).max(16), on: z.boolean() }).parse(input);
      const { message, channel } = await requireMessage(ctx, body.messageId);
      if (message.withdrawn_at) throw new HttpError(409, "This message was withdrawn.");
      const { error } = await db.from("chat_reactions").upsert({ message_id: message.id, user_id: ctx.user.id, emoji: body.emoji, created_at: new Date().toISOString(), removed_at: body.on ? null : new Date().toISOString() }, { onConflict: "message_id,user_id,emoji" });
      fail(error);
      await notify(ctx, channel, { c: channel.id, s: channel.last_seq, m: message.id }, { clientsToo: false });
      return null;
    }

    case "chat.edit": {
      const body = z.object({ messageId: id, body: z.string().trim().min(1).max(8000) }).parse(input);
      const { message, channel } = await requireMessage(ctx, body.messageId);
      if (message.sender_user_id !== ctx.user.id) throw new HttpError(403, "You can only edit your own messages.");
      if (message.kind !== "message" || message.file || message.withdrawn_at) throw new HttpError(409, "This message cannot be edited.");
      const { data: last, error: lastError } = await db.from("chat_message_revisions").select("revision").eq("message_id", message.id).order("revision", { ascending: false }).limit(1);
      fail(lastError);
      const revision = ((last ?? [])[0]?.revision ?? 0) + 1;
      const now = new Date().toISOString();
      const { error } = await db.from("chat_message_revisions").insert({ message_id: message.id, revision, change: "edit", body: body.body, changed_by: ctx.user.id, changed_at: now });
      fail(error, "The edit could not be saved. Try again.");
      const { error: updateError } = await db.from("chat_messages").update({ edited_at: now, edit_count: revision }).eq("id", message.id);
      fail(updateError);
      await audit(ctx, "Message edited", "message", message.id);
      await notify(ctx, channel, { c: channel.id, s: channel.last_seq, m: message.id }, { clientsToo: message.visibility === "shared" });
      return null;
    }

    case "chat.withdraw": {
      const body = z.object({ messageId: id }).parse(input);
      const { message, channel } = await requireMessage(ctx, body.messageId);
      if (message.sender_user_id !== ctx.user.id) throw new HttpError(403, "You can only withdraw your own messages.");
      if (message.kind === "alert" || message.withdrawn_at) throw new HttpError(409, "This message stays on the record.");
      const { data: last, error: lastError } = await db.from("chat_message_revisions").select("revision").eq("message_id", message.id).order("revision", { ascending: false }).limit(1);
      fail(lastError);
      const now = new Date().toISOString();
      const { error } = await db.from("chat_message_revisions").insert({ message_id: message.id, revision: ((last ?? [])[0]?.revision ?? 0) + 1, change: "withdraw", body: null, changed_by: ctx.user.id, changed_at: now });
      fail(error);
      const { error: updateError } = await db.from("chat_messages").update({ withdrawn_at: now }).eq("id", message.id);
      fail(updateError);
      await audit(ctx, "Message withdrawn", "message", message.id);
      await notify(ctx, channel, { c: channel.id, s: channel.last_seq, m: message.id }, { clientsToo: message.visibility === "shared" });
      return null;
    }

    case "chat.pin": case "chat.share": {
      if (!lead(ctx)) throw new HttpError(403, "Only supervisors and control can do this.");
      const body = z.object({ messageId: id, on: z.boolean() }).parse(input);
      const { message, channel } = await requireMessage(ctx, body.messageId);
      if (action === "chat.pin") {
        const { error } = await db.from("chat_pins").upsert({ channel_id: channel.id, message_id: message.id, pinned_by: ctx.user.id, pinned_at: new Date().toISOString(), unpinned_at: body.on ? null : new Date().toISOString() }, { onConflict: "channel_id,message_id" });
        fail(error);
      } else {
        if (message.sender_kind === "client") throw new HttpError(409, "Client messages are always visible to the client.");
        const { error } = await db.from("chat_messages").update({ visibility: body.on ? "shared" : "internal" }).eq("id", message.id);
        fail(error);
      }
      await audit(ctx, action === "chat.pin" ? (body.on ? "Message pinned" : "Message unpinned") : (body.on ? "Message shared with client" : "Message unshared"), "message", message.id);
      await notify(ctx, channel, { c: channel.id, s: channel.last_seq, m: message.id }, { clientsToo: true });
      return null;
    }

    default: throw new HttpError(404, "Unknown messaging action.");
  }
}
