import type { ThreadMessage } from "./message-thread.ts";

const stamp = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "medium", timeZone: "Europe/London" });

/** The PDF font covers Latin text only, so emoji and other symbols are written out rather than dropped silently. */
export function pdfSafe(text: string): string {
  return text.replace(/\r\n?/g, "\n").replace(/[^\n -~ -ɏ–—‘’“”•…€]/gu, (char) => (/\p{Extended_Pictographic}/u.test(char) ? "[emoji]" : "?")).replace(/(\[emoji\])+/g, "[emoji]");
}

/** Stable JSON so the same records always hash to the same value. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).sort().map((key) => JSON.stringify(key) + ":" + canonical((value as Record<string, unknown>)[key])).join(",") + "}";
  return JSON.stringify(value);
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export type TranscriptInput = { organisation: string; channel: string; scope: string; exportedBy: string; exportedAt: string; items: readonly ThreadMessage[]; rawRecords: readonly unknown[]; hash: string };

/** Plain-text audit record of a conversation. Edited and withdrawn messages keep their original wording. */
export function buildTranscript(input: TranscriptInput): string {
  const lines: string[] = [];
  lines.push(`Conversation record: ${input.channel}`, `Scope: ${input.scope}`, `Exported ${stamp(input.exportedAt)} by ${input.exportedBy}`, `Messages: ${input.items.length}  ·  Records included: ${input.rawRecords.length}`, `Integrity hash (SHA-256): ${input.hash}`, "All times are UK local time. Records are kept exactly as sent; reactions, edits, withdrawals and pins are shown as separate events.", "");
  const byId = new Map(input.items.map((item) => [item.id, item]));
  for (const item of input.items) {
    const tags = [item.kind && item.kind !== "message" ? item.kind.toUpperCase() : "", item.priority && item.priority !== "normal" ? item.priority.toUpperCase() : "", item.incident ? `incident ${item.incident}` : ""].filter(Boolean);
    lines.push(`[${stamp(item.at)}] ${item.from}${tags.length ? "  (" + tags.join(", ") + ")" : ""}`);
    if (item.replyTo) { const quoted = byId.get(item.replyTo); lines.push(`  In reply to ${quoted ? quoted.from + " at " + stamp(quoted.at) : "an earlier message"}`); }
    if (item.file) lines.push(`  File: ${item.file.name} (${item.file.type}, ${item.file.size} bytes, SHA-256 ${item.file.sha256})`);
    if (!item.file || (item.text && item.text !== "Shared a file")) lines.push(`  ${item.text.split("\n").join("\n  ")}`);
    for (const edit of item.edited?.history ?? []) lines.push(`  Edited ${stamp(edit.at)} to: ${edit.text.split("\n").join("\n  ")}`);
    if (item.withdrawn) lines.push(`  WITHDRAWN by sender ${stamp(item.withdrawn.at)} (original wording above retained)`);
    if (item.pinned) lines.push(`  Pinned by ${item.pinned.by} ${stamp(item.pinned.at)}`);
    if (item.shared) lines.push(`  Shared on client page by ${item.shared.by} ${stamp(item.shared.at)}`);
    if (item.mentions?.length) lines.push(`  Mentioned: ${item.mentions.join(", ")}`);
    if (item.reactions.length) lines.push(`  Reactions: ${item.reactions.map((reaction) => `${reaction.emoji} ${reaction.by.join(", ")}`).join("; ")}`);
    if (item.ack?.required) {
      const by = item.ack.by;
      lines.push(by.length ? `  Acknowledged by: ${by.map((name) => { const at = item.ack?.at?.[name]; const seconds = at ? Math.round((Date.parse(at) - Date.parse(item.at)) / 1000) : null; return at ? `${name} at ${stamp(at)} (+${seconds}s)` : `${name} (time not recorded)`; }).join("; ")}` : "  Acknowledged by: nobody");
    }
    lines.push("");
  }
  lines.push("End of record.", `Integrity hash (SHA-256): ${input.hash}`);
  return pdfSafe(lines.join("\n"));
}
