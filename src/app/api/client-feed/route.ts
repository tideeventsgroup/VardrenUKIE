import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { database } from "@/server/database";
import { verifySameOrigin, HttpError } from "@/server/auth-session";
import { readLimitedBody } from "@/server/http";
import { getLocalAuth } from "@/lib/local-auth/server";
import { countAttempt } from "@/server/rate-limit";
import { buildThread } from "@/domain/message-thread";
import type { Message } from "@/services/mock/data/ops";
import type { Json } from "@/lib/supabase/database.types";

/**
 * The page a security company's client sees. A supervisor creates the link and chooses which updates appear on it.
 * Nothing else from the conversation is visible, staff names are never shown, and requests arrive in the site
 * channel as acknowledgement-required messages so response times are measured.
 */
const requestSchema = z.object({
  action: z.enum(["view", "request"]), token: z.string().regex(/^[a-f0-9]{64}$/),
  name: z.string().trim().min(2).max(80).optional(), text: z.string().trim().min(2).max(2000).optional(), website: z.string().max(200).optional(),
});

export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    verifySameOrigin(request);
    const body = requestSchema.parse(JSON.parse(new TextDecoder().decode(await readLimitedBody(request, 20_000))));
    const tokenHash = createHash("sha256").update(body.token).digest("hex");
    const db = database();
    const { data: link, error } = await db.from("operational_records").select("organization_id,created_by,payload").eq("record_type", "clientLinks").eq("payload->>tokenHash", tokenHash).maybeSingle();
    const info = link?.payload as Record<string, unknown> | undefined;
    if (error || !link || !info || info.revoked || Date.parse(String(info.expires)) <= Date.now()) throw new HttpError(404, "This link has expired or is no longer available. Ask your security contact for a new one.");
    const channel = String(info.channel);

    if (body.action === "request") {
      if (body.website) return Response.json({ ok: true }, { headers });
      if (!body.name || !body.text) throw new HttpError(400, "Enter your name and what you need.");
      const { database: limits } = await getLocalAuth();
      const visitor = createHash("sha256").update(request.headers.get("x-vercel-forwarded-for") ?? "unknown").digest("hex").slice(0, 24);
      if (await countAttempt(limits, "client:" + tokenHash.slice(0, 16), 3600_000) > 20 || await countAttempt(limits, "client-ip:" + visitor, 3600_000) > 10) throw new HttpError(429, "Too many requests. Please phone your security contact.");
      const id = randomUUID();
      const message = { id, channel, from: "Client: " + body.name, at: new Date().toISOString(), text: body.text, kind: "client", priority: "urgent", ack: { required: true, by: [] }, clientLink: String(info.id) };
      const { error: insertError } = await db.from("operational_records").insert({ organization_id: link.organization_id, record_type: "messages", reference: id, payload: message as NonNullable<Json>, created_by: link.created_by });
      if (insertError) throw new HttpError(500, "Your request could not be sent. Please phone your security contact.");
      return Response.json({ ok: true }, { headers });
    }

    const [{ data: rows, error: rowsError }, { data: org }] = await Promise.all([
      db.from("operational_records").select("payload").eq("organization_id", link.organization_id).eq("record_type", "messages").eq("payload->>channel", channel).order("created_at", { ascending: false }).limit(1000),
      db.from("organizations").select("name").eq("id", link.organization_id).maybeSingle(),
    ]);
    if (rowsError) throw new HttpError(500, "Updates could not be loaded.");
    const thread = buildThread((rows ?? []).map((row) => row.payload as unknown as Message), channel);
    const own = (message: { clientLink?: string }) => message.clientLink === info.id;
    const entries = thread.items
      .filter((item) => !item.withdrawn && ((item.shared && item.kind !== "client") || (item.kind === "client" && own(item as unknown as { clientLink?: string }))))
      .map((item) => {
        const first = item.kind === "client" ? Object.values(item.ack?.at ?? {}).sort()[0] : undefined;
        return { id: item.id, at: item.at, text: item.edited?.text ?? item.text, fromClient: item.kind === "client", from: item.kind === "client" ? item.from.replace(/^Client: /, "") : "Security team", acknowledged: item.kind === "client" ? (item.ack?.by.length ?? 0) > 0 : undefined, acknowledgedAt: first };
      });
    return Response.json({ organisation: org?.name ?? "Your security provider", site: String(info.channelName ?? ""), label: String(info.label ?? ""), expires: info.expires, updates: entries }, { headers });
  } catch (error) {
    const status = error instanceof HttpError ? error.status : error instanceof z.ZodError || error instanceof SyntaxError ? 400 : 500;
    return Response.json({ error: error instanceof HttpError ? error.message : status === 400 ? "Please check what you entered." : "This page could not be loaded." }, { status, headers });
  }
}
