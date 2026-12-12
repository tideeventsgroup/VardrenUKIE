import { escalationKind, escalationSteps, kindLabels, type EscalationKind } from "./escalation.ts";

type Measured = { id: string; channel: string; from: string; fromId?: string; at: string; kind?: string; priority?: string; ack?: { required?: boolean; by?: string[]; at?: Record<string, string> }; withdrawn?: unknown };

export type ResponseRow = { id: string; channel: string; kind: EscalationKind; sentAt: string; firstResponseSec: number | null; responder?: string; answered: boolean; withinTarget: boolean | null };
export type ResponseSummary = { total: number; answered: number; unanswered: number; timed: number; withinTarget: number; medianSec: number | null; p90Sec: number | null; fastestSec: number | null };

const percentile = (sorted: number[], p: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)] : null);

/** One row per message that asked for a response. Timings need acknowledgement timestamps, which older messages lack. */
export function responseRows(messages: readonly Measured[], from?: number, to?: number): ResponseRow[] {
  const rows: ResponseRow[] = [];
  for (const message of messages) {
    const kind = escalationKind(message);
    if (!kind || message.withdrawn) continue;
    const sent = Date.parse(message.at);
    if ((from !== undefined && sent < from) || (to !== undefined && sent >= to)) continue;
    const others = (message.ack?.by ?? []).filter((key) => key !== (message.fromId ?? message.from));
    let first: number | null = null, responder: string | undefined;
    for (const name of others) {
      const stamp = message.ack?.at?.[name];
      const seconds = stamp ? Math.round((Date.parse(stamp) - sent) / 1000) : NaN;
      if (Number.isFinite(seconds) && seconds >= 0 && (first === null || seconds < first)) { first = seconds; responder = name; }
    }
    rows.push({ id: message.id, channel: message.channel, kind, sentAt: message.at, firstResponseSec: first, responder, answered: others.length > 0, withinTarget: first === null ? null : first <= escalationSteps[kind][0] });
  }
  return rows.sort((a, b) => a.sentAt.localeCompare(b.sentAt));
}

export function summarise(rows: readonly ResponseRow[]): ResponseSummary {
  const times = rows.flatMap((row) => (row.firstResponseSec === null ? [] : [row.firstResponseSec])).sort((a, b) => a - b);
  const answered = rows.filter((row) => row.answered).length;
  return { total: rows.length, answered, unanswered: rows.length - answered, timed: times.length, withinTarget: rows.filter((row) => row.withinTarget).length, medianSec: percentile(times, 0.5), p90Sec: percentile(times, 0.9), fastestSec: times[0] ?? null };
}

export const kindName = (kind: EscalationKind) => kindLabels[kind];
