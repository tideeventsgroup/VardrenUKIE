import test from "node:test";
import assert from "node:assert/strict";
import { incidentInsights, registerInsights, searchAll } from "../src/domain/insights.ts";

const now = new Date("2026-12-11T12:00:00Z").getTime();
const inc = (ref, category, priority, status, reportedAt, zone = "Bar") => ({ ref, category, priority, status, title: `T ${ref}`, reportedAt, zone });
const reg = (kind, ref, status, fields) => ({ ref, kind, status, createdAt: "2026-12-10T10:00:00Z", createdBy: "u", fields, history: [] });

test("incident insights count the last 30 days only", () => {
  const stats = incidentInsights([inc("A", "Crime", "high", "open", "2026-12-10T10:00:00Z"), inc("B", "Crime", "low", "closed", "2026-12-10T11:00:00Z"), inc("C", "Fire", "low", "open", "2026-10-01T10:00:00Z")], now);
  assert.equal(stats.total, 2);
  assert.equal(stats.open, 1);
  assert.deepEqual(stats.byCategory, [{ label: "Crime", value: 2 }]);
  assert.deepEqual(stats.busiestDay, ["2026-12-10", 2]);
});
test("register insights flag open cases, active exclusions and evidence without a hash", () => {
  const stats = registerInsights([reg("case", "CAS-1", "CAS-O", { title: "x" }), reg("case", "CAS-2", "CAS-C", { title: "y" }), reg("exclusion", "EXC-1", "EXC-05", { title: "z" }), reg("evidence", "EVD-1", "Acquired", { title: "e" }), reg("evidence", "EVD-2", "Verified", { title: "f", sha256: "ab" })]);
  assert.equal(stats.openCases, 1); assert.equal(stats.activeExclusions, 1); assert.equal(stats.unverifiedEvidence, 1);
});
test("search needs two characters and matches references and fields", () => {
  const incidents = [inc("INC-OCS-2026-000001", "Crime", "high", "open", "2026-12-10T10:00:00Z")];
  const records = [reg("statement", "WST-OCS-2026-000002", "WST-D", { title: "Jane Smith", narrative: "saw the theft" })];
  assert.deepEqual(searchAll("a", incidents, records), []);
  assert.equal(searchAll("theft", incidents, records)[0].kind, "Witness statement");
  assert.equal(searchAll("000001", incidents, records)[0].kind, "Incident");
});
