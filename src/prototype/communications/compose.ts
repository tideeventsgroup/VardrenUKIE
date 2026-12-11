import type { Message, MessageKind, MessagePriority } from "@/services/mock/data/ops";
import { D } from "../store";

export const priorityLabel: Record<MessagePriority, string> = { normal: "Normal", urgent: "Urgent", critical: "Critical" };

/** Builds a message the way the server expects: sender is the signed-in officer and nobody has acknowledged yet. */
export function makeMessage(input: { channel: string; text: string; priority?: MessagePriority; kind?: MessageKind; incident?: string; requireAck?: boolean }): Message {
  const priority = input.priority ?? "normal";
  const needsAck = input.requireAck ?? (priority === "critical" || input.kind === "broadcast" || input.kind === "checkin" || input.kind === "alert");
  return {
    id: crypto.randomUUID(), channel: input.channel, from: D.me.name, at: new Date().toISOString(), text: input.text.trim(),
    ...(priority !== "normal" ? { priority } : {}),
    ...(input.kind && input.kind !== "message" ? { kind: input.kind } : {}),
    ...(input.incident ? { incident: input.incident } : {}),
    ...(needsAck ? { ack: { required: true, by: [] } } : {}),
  };
}

export const quickReplies = ["Received", "On my way", "On scene", "All clear", "Need assistance", "Stand by"] as const;
