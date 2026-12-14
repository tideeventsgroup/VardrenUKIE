import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, value: unknown) => new Response(JSON.stringify(value), {
  status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
});
const digest = async (token: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))), (byte) => byte.toString(16).padStart(2, "0")).join("");

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return reply(405, { error: "Use POST." });
  const url = Deno.env.get("SUPABASE_URL");
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !secret) return reply(503, { error: "Approval service is unavailable." });
  const raw = await request.text();
  if (raw.length > 400_000) return reply(413, { error: "This response is too large." });
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw); } catch { return reply(400, { error: "Invalid request." }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return reply(400, { error: "Invalid request." });
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  if (body.action === "issue") return reply(403, { error: "Issue approval links through the Vardren application." });

  if (typeof body.token !== "string" || !/^[0-9a-f]{64}$/.test(body.token)) return reply(404, { error: "This approval link is unavailable." });
  const tokenHash = await digest(body.token);
  if (body.action === "view") {
    const { data: approval, error } = await admin.from("statement_approvals")
      .select("snapshot, snapshot_hash, expires_at, status, responded_at").eq("token_hash", tokenHash).maybeSingle();
    if (error || !approval || approval.status === "revoked" || Date.parse(approval.expires_at) <= Date.now()) return reply(404, { error: "This approval link is expired or unavailable. Ask the officer for a new link." });
    const witness = approval.snapshot.witness ?? {};
    return reply(200, {
      status: approval.status, expires: approval.expires_at, respondedAt: approval.responded_at,
      text: approval.snapshot.text, witnessName: [witness.forenames, witness.surname].filter(Boolean).join(" "),
      hash: approval.snapshot_hash,
    });
  }
  if (body.action === "respond") {
    if (!["approve", "reject"].includes(String(body.decision)) || typeof body.name !== "string" || body.name.trim().length < 2 || body.name.length > 160) return reply(400, { error: "Enter your name and choose a response." });
    if (body.decision === "approve" && (typeof body.signature !== "string" || !body.signature.startsWith("data:image/png;base64,iVBOR") || body.signature.length > 300_000)) return reply(400, { error: "Draw and apply your signature." });
    if (body.decision === "reject" && (typeof body.reason !== "string" || body.reason.trim().length < 10 || body.reason.length > 4000)) return reply(400, { error: "Explain what needs correction (10–4000 characters)." });
    const { data: state, error } = await admin.rpc("complete_statement_approval", {
      p_token_hash: tokenHash, p_decision: body.decision, p_signer: body.name,
      p_signature: body.decision === "approve" ? body.signature : null, p_reason: body.decision === "reject" ? body.reason : null,
    });
    return error ? reply(409, { error: error.message }) : reply(200, { state });
  }
  return reply(400, { error: "Unknown approval action." });
});
