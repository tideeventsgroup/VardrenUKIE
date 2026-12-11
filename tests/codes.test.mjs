import test from "node:test";
import assert from "node:assert/strict";
import { formatReference, parseReference, organisationCode, referencePrefixes, codeLibraries, intelligenceGrade, isIntelligenceGrade, priorities, officerStatuses, dispatchStatuses } from "../src/domain/codes.ts";

test("references follow TYPE-ORG-YEAR-SEQUENCE and round-trip", () => {
  const ref = formatReference("INC", "OCS", 2026, 142);
  assert.equal(ref, "INC-OCS-2026-000142");
  assert.deepEqual(parseReference(ref), { type: "INC", org: "OCS", year: 2026, sequence: 142 });
});
test("invalid or unknown references are rejected", () => {
  assert.equal(parseReference("XXX-OCS-2026-000142"), null);
  assert.equal(parseReference("INC-OCS-26-1"), null);
  assert.equal(parseReference("inc-ocs-2026-000142"), null);
  assert.throws(() => formatReference("ZZZ", "OCS", 2026, 1));
  assert.throws(() => formatReference("INC", "OCS", 2026, 0));
});
test("organisation codes are stable uppercase letters and digits", () => {
  assert.equal(organisationCode("northgate-retail"), "NORTHG");
  assert.equal(organisationCode("a"), "AX");
});
test("every spec code set is present with unique codes", () => {
  assert.equal(referencePrefixes.length, 22);
  assert.equal(priorities.length, 5);
  assert.equal(officerStatuses.length, 16);
  assert.equal(dispatchStatuses.length, 12);
  for (const library of codeLibraries) assert.equal(new Set(library.rows.map((row) => row.code)).size, library.rows.length, library.id);
});
test("intelligence grades format and validate", () => {
  assert.equal(intelligenceGrade("B", "3", "H2"), "B3-H2");
  assert.equal(isIntelligenceGrade("B3-H2"), true);
  assert.equal(isIntelligenceGrade("D3-H2"), false);
  assert.equal(isIntelligenceGrade("B3-H9"), false);
});
