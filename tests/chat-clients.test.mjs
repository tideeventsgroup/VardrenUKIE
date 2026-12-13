import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const route = read("src/app/api/client-chat/route.ts");
const chat = read("src/server/chat.ts");
const upload = read("src/app/api/chat/attachment/route.ts");
const retention = read("supabase/migrations/20261213030000_chat_clients_retention.sql");

test("the client route only ever loads shared messages and checks the link on every call", () => {
  assert.match(route, /\.eq\("visibility", "shared"\)/);
  assert.match(route, /revoked_at/);
  assert.match(route, /expires_at/);
  assert.match(route, /verifySameOrigin/);
  assert.match(route, /countAttempt/);
  assert.match(route, /website/, "honeypot field");
  assert.match(route, /\{ kind: "client" as const, id: found\.id \}/, "messages are presented from the client's point of view");
});

test("the client route never returns staff names, ids or mentions", () => {
  assert.doesNotMatch(route, /profiles|full_name|sender_user_id|\bmentions\b/);
});

test("client messages are posted through the single posting function as the client, always shared", () => {
  assert.match(route, /p_sender_kind: "client"/);
  assert.match(route, /p_visibility: "shared"/);
  assert.match(route, /p_user_id: null/);
});

test("issuing and revoking client links needs a supervisor and the PIN, and links are stored hashed", () => {
  const issue = chat.slice(chat.indexOf('case "chat.clientIssue"'), chat.indexOf('case "chat.clientRevoke"'));
  assert.match(issue, /requireLead/);
  assert.match(issue, /requireStepUp/);
  assert.match(issue, /token_hash: hashToken\(token\)/);
  assert.doesNotMatch(issue, /token_hash: token/);
  const revoke = chat.slice(chat.indexOf('case "chat.clientRevoke"'), chat.indexOf('case "chat.retention"'));
  assert.match(revoke, /requireLead/);
  assert.match(revoke, /requireStepUp/);
});

test("retention is changed only by an administrator with the PIN, and exports need the PIN", () => {
  const block = chat.slice(chat.indexOf('case "chat.retention"'), chat.indexOf('case "chat.hold"'));
  assert.match(block, /can\(ctx, "admin"\)/);
  assert.match(block, /requireStepUp/);
  const exported = chat.slice(chat.indexOf('case "chat.export"'));
  assert.match(exported, /requireStepUp/);
  assert.match(exported, /audit\(ctx, "Channel exported"/);
});

test("file uploads check channel access and post through chat_post", () => {
  assert.match(upload, /staffMayPost/);
  assert.match(upload, /rpc\("chat_post"/);
  assert.match(upload, /verifySameOrigin/);
  assert.match(upload, /validDocumentFile/);
});

test("retention never removes held or incident conversations, and only an explicit switch allows deletion", () => {
  assert.match(retention, /not c\.legal_hold and c\.kind <> 'incident' and c\.incident_ref is null/);
  assert.match(retention, /set_config\('opero\.chat_purge', 'on', true\)/);
  assert.match(retention, /retention_days between 30 and 3650/);
});

test("every new action checks channel access or lead status", () => {
  for (const name of ["chat.hold", "chat.verify", "chat.export", "chat.fileUrl", "chat.openIncident", "chat.clients"]) {
    const start = chat.indexOf(`case "${name}"`);
    assert.ok(start > 0, name + " exists");
    const end = chat.indexOf("    case \"", start + 10);
    const body = chat.slice(start, end < 0 ? undefined : end);
    assert.match(body, /readableChannel|requireMessage|requireLead|requireCapability/, name + " is guarded");
  }
});
