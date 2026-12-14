import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql = readFileSync(new URL("../supabase/migrations/20261213010000_chat_core.sql", import.meta.url), "utf8");
const tables = ["chat_clients", "chat_channels", "chat_members", "chat_messages", "chat_message_revisions", "chat_reactions", "chat_pins", "chat_reads"];

test("every chat table exists, has RLS on and is service-role only", () => {
  for (const table of tables) assert.match(sql, new RegExp(`create table public\\.${table} \\(`), table);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.%I from public, anon, authenticated/);
  assert.match(sql, /grant select, insert, update, delete on public\.%I to service_role/);
  for (const table of tables) assert.ok(sql.includes(`'${table}'`), `${table} is in the RLS loop`);
});

test("messages are numbered per channel and a retry cannot duplicate", () => {
  assert.match(sql, /unique \(channel_id, seq\)/);
  assert.match(sql, /from public\.chat_channels where id = p_channel_id and organization_id = p_organization_id for update/);
  assert.match(sql, /chat_messages_user_idem[^;]*client_msg_id/);
  assert.match(sql, /'duplicate', true/);
});

test("sent messages are fixed and cannot be deleted outside a retention purge", () => {
  assert.match(sql, /Sent messages are fixed/);
  assert.match(sql, /opero\.chat_purge/); // original migration; renamed to vardren.chat_purge by 20261214050000_vardren_rename.sql
  assert.match(sql, /create trigger chat_messages_guard before update or delete/);
  assert.match(sql, /create trigger chat_revisions_guard/);
});

test("clients only ever post shared messages and need a live membership", () => {
  assert.match(sql, /check \(sender_kind <> 'client' or visibility = 'shared'\)/);
  assert.match(sql, /revoked_at is null and \(expires_at is null or expires_at > now\(\)\)/);
});

test("the posting and import functions are not callable by the public", () => {
  assert.match(sql, /revoke all on function public\.chat_post\([^)]*\) from public, anon, authenticated/);
  assert.match(sql, /revoke all on function public\.chat_import_legacy\(uuid\) from public, anon, authenticated/);
});

test("the import refuses to drop messages it cannot place", () => {
  assert.match(sql, /Legacy messages without a channel need mapping first/);
});

test("acknowledgements are removed from the chat model", () => {
  const drop = readFileSync(new URL("../supabase/migrations/20261213020000_chat_drop_acks.sql", import.meta.url), "utf8");
  assert.match(drop, /drop table public\.chat_acks/);
  assert.match(drop, /drop column ack_required, drop column ack_due_at, drop column legacy_ack/);
  assert.doesNotMatch(drop.split("create function public.chat_post")[1], /ack_required|p_ack/);
});

test("the rename migration moves the retention switch to the Vardren name", async () => {
  const { readFileSync } = await import("node:fs");
  const rename = readFileSync(new URL("../supabase/migrations/20261214050000_vardren_rename.sql", import.meta.url), "utf8");
  assert.match(rename, /'opero\.chat_purge', 'vardren\.chat_purge'/);
  assert.match(readFileSync(new URL("../src/server/chat.ts", import.meta.url), "utf8") + readFileSync(new URL("../src/server/workspace.ts", import.meta.url), "utf8"), /vardren/);
});
