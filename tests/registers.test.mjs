import test from "node:test";
import assert from "node:assert/strict";
import { registerKinds, registerProblem, kindById } from "../src/domain/registers.ts";
import { parseReference } from "../src/domain/codes.ts";

const make = (kind, ref, status, fields = {}) => ({ ref, kind, status, createdAt: "2026-12-11T10:00:00.000Z", createdBy: "u1", fields, history: [{ at: "2026-12-11T10:00:00.000Z", by: "A", status }] });
test("every register kind uses a valid prefix and unique statuses", () => {
  for (const kind of registerKinds) {
    assert.ok(parseReference(`${kind.prefix}-OCS-2026-000001`), kind.id);
    assert.equal(new Set(kind.statuses.map((s) => s.code)).size, kind.statuses.length, kind.id);
  }
});
test("a new record needs its prefix, required fields and a single history entry", () => {
  assert.equal(registerProblem(null, make("dispatch", "CAD-OCS-2026-000001", "CAD-00", { title: "Fault", priority: "P3" })), null);
  assert.match(registerProblem(null, make("dispatch", "INC-OCS-2026-000001", "CAD-00", { title: "Fault", priority: "P3" })), /CAD reference/);
  assert.match(registerProblem(null, make("dispatch", "CAD-OCS-2026-000001", "CAD-00", { priority: "P3" })), /required/);
  assert.match(registerProblem(null, make("dispatch", "CAD-OCS-2026-000001", "CAD-99", { title: "x", priority: "P3" })), /status/);
});
test("submitted statements are locked but can move status with a history entry", () => {
  const original = make("statement", "WST-OCS-2026-000001", "WST-S", { title: "W", statementType: "Officer statement", narrative: "I saw it" });
  assert.match(registerProblem(original, { ...original, fields: { ...original.fields, narrative: "Changed" } }), /locked/);
  const amended = { ...original, status: "WST-A", history: [...original.history, { at: "2026-12-11T11:00:00.000Z", by: "B", status: "WST-A" }] };
  assert.equal(registerProblem(original, amended), null);
  assert.match(registerProblem(original, { ...original, status: "WST-A" }), /history/);
});
test("history is append-only and identity is fixed", () => {
  const original = make("case", "CAS-OCS-2026-000001", "CAS-O", { title: "Thefts" });
  assert.match(registerProblem(original, { ...original, history: [] }), /History/);
  assert.match(registerProblem(original, { ...original, createdBy: "u2" }), /cannot change/);
  assert.ok(kindById("case"));
});
