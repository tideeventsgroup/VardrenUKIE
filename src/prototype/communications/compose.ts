import type { Message, MessageKind, MessagePriority } from "@/services/mock/data/ops";
import type { EventKind } from "@/domain/message-thread";
import { D } from "../store";

export const priorityLabel: Record<MessagePriority, string> = { normal: "Normal", urgent: "Urgent", critical: "Critical" };

/** Builds a message the way the server expects: sender is the signed-in officer and nobody has acknowledged yet. */
export function makeMessage(input: { channel: string; text: string; priority?: MessagePriority; kind?: MessageKind; incident?: string; requireAck?: boolean; replyTo?: string; mentions?: string[]; mentionIds?: string[] }): Message {
  const priority = input.priority ?? "normal";
  const needsAck = input.requireAck ?? (priority === "critical" || input.kind === "broadcast" || input.kind === "checkin" || input.kind === "alert");
  return {
    id: crypto.randomUUID(), channel: input.channel, from: D.me.name, fromId: D.me.id, at: new Date().toISOString(), text: input.text.trim(),
    ...(priority !== "normal" ? { priority } : {}),
    ...(input.kind && input.kind !== "message" ? { kind: input.kind } : {}),
    ...(input.incident ? { incident: input.incident } : {}),
    ...(input.replyTo ? { replyTo: input.replyTo } : {}),
    ...(input.mentions?.length ? { mentions: input.mentions, mentionIds: input.mentionIds ?? [] } : {}),
    ...(needsAck ? { ack: { required: true, by: [] } } : {}),
  };
}

/** Reactions, edits, withdrawals and pins are follow-up events: the original message is never changed. */
export function makeEvent(input: { channel: string; kind: EventKind; targetId: string; emoji?: string; op?: "add" | "remove"; text?: string }): Message {
  const text = input.text ?? (input.kind === "reaction" ? input.emoji ?? "" : input.kind === "pin" ? (input.op === "remove" ? "Unpinned" : "Pinned") : "Withdrawn");
  return { id: crypto.randomUUID(), channel: input.channel, from: D.me.name, fromId: D.me.id, at: new Date().toISOString(), text, kind: input.kind, targetId: input.targetId, ...(input.emoji ? { emoji: input.emoji } : {}), ...(input.op ? { op: input.op } : {}) };
}

export const quickReplies = ["Received", "On my way", "On scene", "All clear", "Need assistance", "Stand by"] as const;
export const reactionEmoji = ["👍", "✅", "👀", "🙏", "⚠️", "❤️"] as const;
export const emojiPalette = ["👍", "👎", "✅", "❌", "👀", "🙏", "👏", "🙌", "💪", "🚨", "⚠️", "🛑", "📍", "🚑", "🚓", "🔥", "😀", "😂", "😅", "🙂", "😮", "😢", "😡", "🤔", "❤️", "🎉", "☕", "👋", "👌", "🤝", "🕐", "📞"] as const;
