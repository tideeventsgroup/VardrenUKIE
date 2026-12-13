import "server-only";
import { createHmac } from "node:crypto";

/**
 * The live signal. It only ever says "something changed in channel X"; the app then asks the permission-checked API for the content.
 * Each person has one unguessable topic derived from a server secret, so no message text and no useful names travel through Realtime.
 * If the secret or database URL is missing, nothing is sent and the app falls back to its regular refresh.
 */
export type Target = { kind: "staff" | "client"; id: string };

export function chatTopic(organizationId: string, target: Target): string | null {
  const secret = process.env.CHAT_SIGNAL_SECRET;
  if (!secret || secret.length < 32) return null;
  return "chat-" + createHmac("sha256", secret).update(`${organizationId}:${target.kind}:${target.id}`).digest("base64url").slice(0, 32);
}

export type SignalPayload = { c: string; s: number; m?: string };

export async function sendSignal(organizationId: string, targets: Target[], payload: SignalPayload): Promise<void> {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || targets.length === 0) return;
  const messages = targets.flatMap((target) => { const topic = chatTopic(organizationId, target); return topic ? [{ topic, event: "chat", payload, private: false }] : []; });
  for (let i = 0; i < messages.length; i += 100) {
    try {
      await fetch(`${url}/realtime/v1/api/broadcast`, {
        method: "POST", headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
        body: JSON.stringify({ messages: messages.slice(i, i + 100) }), signal: AbortSignal.timeout(3000),
      });
    } catch { /* the app's regular refresh still picks the change up */ }
  }
}
