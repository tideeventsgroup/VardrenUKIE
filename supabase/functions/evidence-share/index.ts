import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const respond = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

Deno.serve(async (request: Request) => {
  if (request.method !== "GET") return respond(405);
  const token = new URL(request.url).searchParams.get("token");
  if (!token || token.length < 64 || token.length > 200) return respond(404);

  const projectUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!projectUrl || !serviceRoleKey) return respond(503);

  const tokenBytes = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", tokenBytes);
  const tokenHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const supabase = createClient(projectUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: share, error } = await supabase.from("evidence_shares")
    .select("id, organization_id, expires_at, allow_download, approved_by, revoked_at, evidence_items(storage_path)")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (error || !share || !share.approved_by || share.revoked_at || Date.parse(share.expires_at) <= Date.now()) return respond(404);

  const evidence = share.evidence_items as unknown as { storage_path: string | null } | null;
  if (!evidence?.storage_path) return respond(404);
  const remainingSeconds = Math.floor((Date.parse(share.expires_at) - Date.now()) / 1000);
  const expirySeconds = Math.min(60, remainingSeconds);
  const { data: signed, error: signError } = await supabase.storage.from("vardren-evidence").createSignedUrl(
    evidence.storage_path,
    expirySeconds,
    { download: share.allow_download },
  );
  if (signError || !signed?.signedUrl) return respond(404);
  const { error: auditError } = await supabase.from("audit_events").insert({
    organization_id: share.organization_id, actor_id: null,
    action: "External evidence share link opened", record_type: "evidence-share", record_id: share.id,
  });
  if (auditError) return respond(503);
  return new Response(null, { status: 302, headers: { Location: signed.signedUrl, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
});
