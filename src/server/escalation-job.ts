import "server-only";
import { escalationState, type EscalationState } from "@/domain/escalation";
import { database } from "./database";
import { sendPush } from "./push";

type Row = { organization_id: string; reference: string; payload: Record<string, unknown>; created_by: string };
type Loose = {
  from(table: string): {
    select(cols: string): { eq(col: string, value: string): { gte(col: string, value: string): { limit(count: number): Promise<{ data: Row[] | null; error: { message: string } | null }> } } };
    upsert(rows: unknown, options: { onConflict: string; ignoreDuplicates: boolean }): { select(cols: string): Promise<{ data: { level: number }[] | null; error: { message: string } | null }> };
  };
};

const WINDOW_MS = 3 * 3600_000;
const titles = ["", "Response overdue: escalated to supervisors", "Response overdue: escalated to control", "No response: call them now"];

/**
 * Sends one generic push per message per escalation level, to the people who should act at that level.
 * Level 1 goes to supervisors and administrators, level 2 adds control, level 3 goes to everyone responsible.
 * A notice row per (message, level) makes the job safe to run every minute and safe to run twice.
 * If the job was down and a message is already at level 3, only the latest level is sent.
 */
export async function runEscalations(now = Date.now()) {
  const db = database();
  const loose = db as unknown as Loose;
  const since = new Date(now - WINDOW_MS).toISOString();
  const { data: messages, error } = await loose.from("operational_records").select("organization_id,reference,payload,created_by").eq("record_type", "messages").gte("created_at", since).limit(2000);
  if (error) throw new Error("Could not load messages to check.");
  const due: { row: Row; state: EscalationState }[] = [];
  const channelCache = new Map<string, string[] | undefined>();
  for (const row of messages ?? []) {
    const payload = row.payload as { at?: string; ack?: { required?: boolean }; kind?: string; priority?: string; channel?: string; from?: string; fromId?: string; id?: string; withdrawn?: unknown };
    if (payload.ack?.required !== true || typeof payload.at !== "string") continue;
    const key = `${row.organization_id}/${payload.channel}`;
    if (!channelCache.has(key) && payload.channel) {
      const { data } = await (db.from("operational_records").select("payload").eq("organization_id", row.organization_id).eq("record_type", "channels").eq("reference", payload.channel).maybeSingle());
      const participants = (data?.payload as { kind?: string; participantIds?: unknown } | undefined)?.participantIds;
      channelCache.set(key, Array.isArray(participants) ? participants.filter((item): item is string => typeof item === "string") : undefined);
    }
    const state = escalationState({ id: String(payload.id ?? row.reference), from: String(payload.from ?? ""), fromId: payload.fromId ?? row.created_by, at: payload.at, kind: payload.kind, priority: payload.priority, ack: payload.ack as never, withdrawn: payload.withdrawn }, now, channelCache.get(key));
    if (state && state.level >= 1) due.push({ row, state });
  }
  let sent = 0;
  for (const { row, state } of due) {
    const levels = [1, 2, 3].filter((level) => level <= state.level);
    // Only levels this run newly claims are returned, so repeated or overlapping runs never notify twice.
    const { data: claimed, error: claimError } = await loose.from("escalation_notices").upsert(levels.map((level) => ({ organization_id: row.organization_id, message_ref: row.reference, level })), { onConflict: "organization_id,message_ref,level", ignoreDuplicates: true }).select("level");
    if (claimError || !claimed?.length) continue;
    const top = Math.max(...claimed.map((item) => item.level));
    const { data: members } = await db.from("organization_members").select("user_id,role").eq("organization_id", row.organization_id).eq("disabled", false);
    const sender = (row.payload as { fromId?: string }).fromId ?? row.created_by;
    const roles = top === 1 ? ["admin", "supervisor"] : ["admin", "supervisor", "controller"];
    const ids = (members ?? []).filter((member) => roles.includes(member.role) && member.user_id !== sender).map((member) => member.user_id);
    await sendPush(db, row.organization_id, ids, titles[top], top >= 2);
    sent += 1;
  }
  return { checked: messages?.length ?? 0, overdue: due.length, notified: sent };
}
