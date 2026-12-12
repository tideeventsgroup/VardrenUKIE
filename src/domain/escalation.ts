/**
 * Escalation policy for messages that ask people to respond. The policy is a pure function of the message, the
 * acknowledgements on it and the clock, so every device agrees on the level and nothing has to be stored.
 */
export type EscalationKind = "alert" | "critical" | "checkin" | "broadcast" | "client";
export const levelLabels = ["Awaiting response", "Escalated to supervisors", "Escalated to control", "Unanswered: call them"] as const;

/** Seconds after sending at which each level is reached. */
export const escalationSteps: Record<EscalationKind, [number, number, number]> = {
  alert: [60, 180, 300],
  critical: [120, 300, 600],
  checkin: [300, 600, 900],
  broadcast: [600, 1200, 1800],
  client: [900, 1800, 3600],
};
export const kindLabels: Record<EscalationKind, string> = { alert: "Emergency alert", critical: "Critical message", checkin: "Check-in", broadcast: "Broadcast", client: "Client request" };

type Escalatable = { id: string; from: string; fromId?: string; at: string; kind?: string; priority?: string; ack?: { required?: boolean; by?: string[]; at?: Record<string, string> }; withdrawn?: unknown };

export function escalationKind(message: Pick<Escalatable, "kind" | "priority" | "ack">): EscalationKind | null {
  if (message.ack?.required !== true) return null;
  if (message.kind === "alert") return "alert";
  if (message.kind === "checkin") return "checkin";
  if (message.kind === "broadcast") return "broadcast";
  if (message.kind === "client") return "client";
  if (message.priority === "critical") return "critical";
  return null;
}

export type EscalationState = { kind: EscalationKind; level: 0 | 1 | 2 | 3; elapsedSec: number; nextInSec: number | null; missing: string[] };

/**
 * `expected` lists who must confirm (the people in a private group). Without it the first person other than the
 * sender to acknowledge closes the item, which is how an alert or client request is answered in practice.
 */
export function escalationState(message: Escalatable, now: number, expected?: string[]): EscalationState | null {
  const kind = escalationKind(message);
  if (!kind || message.withdrawn) return null;
  const by = message.ack?.by ?? [];
  const everyone = (kind === "checkin" || kind === "broadcast") && expected && expected.length > 0;
  const sender = message.fromId ?? message.from;
  const missing = everyone ? expected.filter((key) => key !== sender && !by.includes(key)) : [];
  const answered = everyone ? missing.length === 0 : by.some((key) => key !== sender);
  if (answered) return null;
  const elapsedSec = Math.max(0, Math.floor((now - Date.parse(message.at)) / 1000));
  const steps = escalationSteps[kind];
  const level = (steps.filter((threshold) => elapsedSec >= threshold).length) as 0 | 1 | 2 | 3;
  return { kind, level, elapsedSec, nextInSec: level >= 3 ? null : steps[level as 0 | 1 | 2] - elapsedSec, missing };
}

export function formatElapsed(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
