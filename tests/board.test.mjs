import test from "node:test";
import assert from "node:assert/strict";
import { dispatchQueue, overdueWelfare, officerRoster } from "../src/domain/board.ts";

const now = new Date("2026-12-11T12:00:00Z").getTime();
const rec = (kind, ref, status, fields, minsAgo = 0) => ({ ref, kind, status, createdAt: new Date(now - minsAgo * 60000).toISOString(), createdBy: "u", fields, history: [{ at: new Date(now - minsAgo * 60000).toISOString(), by: "A", status }] });

test("dispatch queue hides closed tasks and flags breaches first", () => {
  const rows = dispatchQueue([
    rec("dispatch", "CAD-1", "CAD-01", { title: "a", priority: "P1" }, 10),
    rec("dispatch", "CAD-2", "CAD-01", { title: "b", priority: "P3" }, 5),
    rec("dispatch", "CAD-3", "CAD-10", { title: "c", priority: "P1" }, 90),
    rec("dispatch", "CAD-4", "CAD-05", { title: "d", priority: "P1" }, 90),
  ], now);
  assert.deepEqual(rows.map((r) => r.record.ref), ["CAD-1", "CAD-4", "CAD-2"]);
  assert.equal(rows[0].breached, true);
  assert.equal(rows[1].breached, false, "on scene is not a breach");
  assert.equal(rows[0].unassigned, true);
});
test("welfare checks are overdue only when past due and not confirmed safe", () => {
  const rows = overdueWelfare([
    rec("welfare", "WEL-1", "WEL-01", { title: "Sam", dueAt: "2026-12-11T11:30:00Z" }),
    rec("welfare", "WEL-2", "WEL-OK", { title: "Ann", dueAt: "2026-12-11T11:00:00Z" }),
    rec("welfare", "WEL-3", "WEL-01", { title: "Bo", dueAt: "2026-12-11T13:00:00Z" }),
  ], now);
  assert.deepEqual(rows.map((r) => [r.record.ref, r.overdueMinutes]), [["WEL-1", 30]]);
});
test("officer roster derives status from dispatch and welfare", () => {
  const roster = officerRoster([
    rec("dispatch", "CAD-1", "CAD-04", { title: "x", priority: "P2", assignee: "Kyle" }),
    rec("welfare", "WEL-1", "WEL-02", { title: "Sam", dueAt: "2026-12-11T11:00:00Z" }),
  ], now);
  assert.deepEqual(roster.map((r) => [r.name, r.status]), [["Kyle", "ST04"], ["Sam", "ST13"]]);
});
