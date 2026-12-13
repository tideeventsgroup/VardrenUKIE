import test from "node:test";
import assert from "node:assert/strict";
import { staffMayRead, staffMayPost, presentMessage, sendProblem, TEAM_NAME } from "../src/domain/chat.ts";

const staff = { isMember: false, supervisor: false, command: false, permittedSites: ["site-a"] };
const channel = (over = {}) => ({ id: "c1", kind: "site", access: "organisation", posting: "all", name: "Main", site_id: null, restricted: false, archived_at: null, last_seq: 3, ...over });

test("organisation channels are open to staff, restricted ones need a lead", () => {
  assert.equal(staffMayRead(channel(), staff), true);
  assert.equal(staffMayRead(channel({ restricted: true }), staff), false);
  assert.equal(staffMayRead(channel({ restricted: true }), { ...staff, supervisor: true }), true);
  assert.equal(staffMayRead(channel({ restricted: true }), { ...staff, command: true }), true);
});

test("private channels need membership, and direct messages ignore the restricted flag only for members", () => {
  const group = channel({ kind: "group", access: "members" });
  assert.equal(staffMayRead(group, staff), false);
  assert.equal(staffMayRead(group, { ...staff, supervisor: true }), false);
  assert.equal(staffMayRead(group, { ...staff, isMember: true }), true);
  assert.equal(staffMayRead(channel({ kind: "group", access: "members", restricted: true }), { ...staff, isMember: true }), false);
  assert.equal(staffMayRead(channel({ kind: "direct", access: "members" }), { ...staff, isMember: true }), true);
});

test("site channels need that site, archived channels are closed", () => {
  assert.equal(staffMayRead(channel({ access: "site", site_id: "site-a" }), staff), true);
  assert.equal(staffMayRead(channel({ access: "site", site_id: "site-b" }), staff), false);
  assert.equal(staffMayRead(channel({ access: "site", site_id: null }), staff), false);
  assert.equal(staffMayRead(channel({ archived_at: "2026-12-13T00:00:00Z" }), staff), false);
});

test("announcement channels only let supervisors and control post, read-only members cannot post", () => {
  const announce = channel({ kind: "announcement", posting: "supervisors" });
  assert.equal(staffMayPost(announce, staff), false);
  assert.equal(staffMayPost(announce, { ...staff, supervisor: true }), true);
  assert.equal(staffMayPost(channel({ kind: "group", access: "members" }), { ...staff, isMember: true, memberRole: "read_only" }), false);
  assert.equal(staffMayPost(channel(), staff), true);
});

test("broadcasts, critical priority and sharing to clients are for leads", () => {
  assert.ok(sendProblem({ kind: "broadcast", priority: "normal", visibility: "internal" }, false));
  assert.ok(sendProblem({ kind: "message", priority: "critical", visibility: "internal" }, false));
  assert.ok(sendProblem({ kind: "message", priority: "normal", visibility: "shared" }, false));
  assert.equal(sendProblem({ kind: "broadcast", priority: "critical", visibility: "shared" }, true), null);
  assert.equal(sendProblem({ kind: "message", priority: "urgent", visibility: "internal" }, false), null);
});

const row = (over = {}) => ({ id: "m1", seq: 1, created_at: "2026-12-13T00:00:00Z", kind: "message", priority: "normal", body: "Original", reply_to: null, mentions: ["u2"], file: { name: "a.png" }, visibility: "internal", sender_kind: "staff", sender_user_id: "u1", sender_client_id: null, sender_label: null, edited_at: null, edit_count: 0, withdrawn_at: null, ...over });
const ctx = (viewer, over = {}) => ({ viewer, names: new Map([["u1", "Kyle Robb"]]), clientNames: new Map([["k1", "Centre management"]]), latestEdit: new Map(), reactions: new Map([["m1", [{ emoji: "👍", by: ["u1"] }]]]), pinned: new Set(), ...over });

test("staff see real names, reactions and the latest edit", () => {
  const shown = presentMessage(row(), ctx({ kind: "staff", id: "u1" }, { latestEdit: new Map([["m1", "Edited"]]) }));
  assert.equal(shown.from.name, "Kyle Robb");
  assert.equal(shown.body, "Edited");
  assert.equal(shown.mine, true);
  assert.deepEqual(shown.reactions, [{ emoji: "👍", by: ["u1"], mine: true }]);
});

test("clients see staff only as the Security team, with no ids, mentions or reactions", () => {
  const shown = presentMessage(row({ visibility: "shared" }), ctx({ kind: "client", id: "k1" }));
  assert.equal(shown.from.name, TEAM_NAME);
  assert.equal(shown.from.id, null);
  assert.deepEqual(shown.mentions, []);
  assert.deepEqual(shown.reactions, []);
  assert.equal(JSON.stringify(shown).includes("Kyle"), false);
  assert.equal(JSON.stringify(shown).includes("u1"), false);
});

test("staff see client messages as the client, never a person", () => {
  const shown = presentMessage(row({ sender_kind: "client", sender_user_id: null, sender_client_id: "k1", visibility: "shared" }), ctx({ kind: "staff", id: "u1" }));
  assert.equal(shown.from.name, "Centre management");
  assert.equal(shown.from.kind, "client");
});

test("withdrawn messages hide their text and attachment", () => {
  const shown = presentMessage(row({ withdrawn_at: "2026-12-13T01:00:00Z" }), ctx({ kind: "staff", id: "u1" }));
  assert.equal(shown.body, null);
  assert.equal(shown.file, null);
  assert.equal(shown.withdrawn, true);
});

import { readFileSync } from "node:fs";
import { visibleToViewer } from "../src/domain/chat.ts";

test("clients are never shown internal messages", () => {
  assert.equal(visibleToViewer({ visibility: "internal", sender_kind: "staff", sender_client_id: null }, { kind: "client", id: "k1" }), false);
  assert.equal(visibleToViewer({ visibility: "shared", sender_kind: "staff", sender_client_id: null }, { kind: "client", id: "k1" }), true);
  assert.equal(visibleToViewer({ visibility: "internal", sender_kind: "staff", sender_client_id: null }, { kind: "staff", id: "u1" }), true);
});

test("every messaging action checks channel access and is wired into the workspace router", () => {
  const source = readFileSync(new URL("../src/server/chat.ts", import.meta.url), "utf8");
  const router = readFileSync(new URL("../src/server/workspace.ts", import.meta.url), "utf8");
  assert.match(router, /action\.startsWith\("chat\."\)\) return chatAction\(ctx, action, input\)/);
  for (const name of ["chat.since", "chat.send", "chat.read"]) {
    const start = source.indexOf(`case "${name}"`);
    const body = source.slice(start, source.indexOf("\n    case ", start + 10));
    assert.match(body, /readableChannel\(ctx/, name);
  }
  for (const name of ["chat.message", "chat.react", "chat.edit", "chat.withdraw"]) {
    const start = source.indexOf(`case "${name}"`);
    const body = source.slice(start, source.indexOf("\n    case ", start + 10));
    assert.match(body, /requireMessage\(ctx/, name);
  }
  assert.match(source, /Only supervisors and control can do this/);
  assert.doesNotMatch(source, /ack_required|chat_acks/);
});

test("client channels are read and posted by supervisors and control, and never by ordinary staff", () => {
  const client = channel({ kind: "client", access: "members" });
  assert.equal(staffMayRead(client, staff), false);
  assert.equal(staffMayRead(client, { ...staff, supervisor: true }), true);
  assert.equal(staffMayRead(client, { ...staff, command: true }), true);
  assert.equal(staffMayPost(client, { ...staff, supervisor: true }), true);
  assert.equal(staffMayPost(client, staff), false);
});

test("an emergency alert can be raised by anyone who can post, but never shared with a client", () => {
  assert.equal(sendProblem({ kind: "alert", priority: "critical", visibility: "internal" }, false), null);
  assert.match(sendProblem({ kind: "alert", priority: "critical", visibility: "shared" }, true) ?? "", /inside the team/);
  assert.match(sendProblem({ kind: "broadcast", priority: "urgent", visibility: "internal" }, false) ?? "", /supervisors/);
});
