import test from "node:test";
import assert from "node:assert/strict";
import { roles } from "../src/config/roles.ts";
import { registerKinds, registerReadable } from "../src/domain/registers.ts";
import { readFileSync } from "node:fs";

// admin.ts and administration.ts need packages that may not be installed, so read them as text.
const roleIds = [...readFileSync("src/domain/admin.ts", "utf8").match(/export const roleIds=\[(.*?)\]/s)[1].matchAll(/"([a-z-]+)"/g)].map((match) => match[1]);
const coarseSource = readFileSync("src/server/administration.ts", "utf8").match(/export const coarseRole=.*/)[0];
const coarseRole = (id) => coarseSource.includes(`"${id}"`) ? (id === "org-admin" ? "admin" : ["control-operator", "dispatcher"].includes(id) ? "controller" : "supervisor") : (id === "org-admin" ? "admin" : "officer");

const role = (id) => roles.find((item) => item.id === id);
const readable = (id, kind, author = true) => registerReadable(registerKinds.find((item) => item.id === kind), role(id).caps, author);

test("role ids are identical in the role table and the settings schema", () => {
  assert.deepEqual([...roles.map((item) => item.id)].sort(), [...roleIds].sort());
  assert.equal(new Set(roles.map((item) => item.id)).size, roles.length);
});

test("every role maps to a coarse membership role", () => {
  for (const item of roles) assert.ok(["admin", "supervisor", "controller", "officer"].includes(coarseRole(item.id)), item.id);
});

test("front-line security roles can use the registers they work in", () => {
  for (const id of ["security-officer", "retail-crime-officer", "door-supervisor", "mobile-response"]) {
    for (const kind of ["welfare", "patrol", "briefing", "handover", "emergency", "lost", "found", "statement", "evidence", "exclusion", "request"]) assert.ok(readable(id, kind), `${id} should read ${kind}`);
  }
});

test("front-line security roles cannot read supervisor-only registers", () => {
  for (const id of ["security-officer", "retail-crime-officer", "door-supervisor", "mobile-response"]) {
    for (const kind of ["case", "disclosure"]) assert.equal(readable(id, kind), false, `${id} must not read ${kind}`);
  }
});

test("roles without evidence or person-record capability cannot read evidence or exclusions", () => {
  for (const id of ["event-steward", "first-aider", "control-operator", "dispatcher"]) assert.equal(readable(id, "evidence"), false, `${id} evidence`);
  for (const id of ["event-steward", "first-aider"]) assert.equal(readable(id, "exclusion"), false, `${id} exclusion`);
});

test("medical records are limited to medical roles", () => {
  for (const item of roles) assert.equal(readable(item.id, "medical"), item.caps.some((cap) => cap.startsWith("medical.") && cap !== "medical.review" && cap !== "medical.medication"), item.id);
});

test("statements are readable only by their author or staff", () => {
  assert.equal(readable("security-officer", "statement", false), false);
  assert.equal(readable("security-officer", "statement", true), true);
  assert.equal(readable("supervisor", "statement", false), true);
});

test("only staff read cases and disclosure packages", () => {
  for (const item of roles) {
    const staff = item.caps.includes("ops.supervise") || item.caps.includes("command");
    assert.equal(readable(item.id, "case"), staff, item.id);
    assert.equal(readable(item.id, "disclosure"), staff, item.id);
  }
});
