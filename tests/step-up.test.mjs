import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Server sources need packages that may not be installed locally, so they are read as text.
const admin = readFileSync("src/server/administration.ts", "utf8");
const access = readFileSync("src/server/secure-access.ts", "utf8");

const sensitive = ["admin.saveMember", "admin.invite", "admin.revokeInvite", "admin.revokeDevice", "admin.saveIntegrationSecret"];

test("sensitive administrative actions require a fresh PIN confirmation on the server", () => {
  for (const action of sensitive) {
    const start = admin.indexOf(`case "${action}":{`);
    assert.ok(start >= 0, `${action} exists`);
    const body = admin.slice(start, start + 220);
    assert.match(body, /requireStepUp\(ctx\.user\.id,ctx\.sessionId\)/, `${action} calls requireStepUp first`);
  }
});

test("step-up grants are short-lived, per session, and cleared after too many wrong PINs", () => {
  assert.match(access, /STEP_UP_MS = 5 \* 60_000/);
  assert.match(access, /session_id=\? AND user_id=\?/);
  assert.match(access, /DELETE FROM vardren_stepups WHERE session_id=\?/);
  assert.match(access, /code: "STEP_UP_REQUIRED"/);
  assert.match(access, /code: "STEP_UP_NO_PIN"/);
});

test("a locked device cannot be stepped up", () => {
  const start = access.indexOf('case "access.stepUp"');
  assert.match(access.slice(start, start + 600), /if \(locked\) throw new HttpError\(423/);
});
