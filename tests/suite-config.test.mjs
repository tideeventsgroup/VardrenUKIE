import test from "node:test";
import assert from "node:assert/strict";
import { collections } from "../src/config/suite/collections.ts";
import { apps } from "../src/config/suite/apps.ts";
import { appIds } from "../src/config/suite/types.ts";
import { roles } from "../src/config/roles.ts";

const allCaps = new Set(roles.flatMap((role) => role.caps));
["admin", "hr.sensitive", "hr.cases", "hr.health", "command", "reports"].forEach((cap) => allCaps.add(cap));

test("every collection is internally consistent", () => {
  const ids = new Set(), prefixes = new Set();
  for (const col of collections) {
    assert.ok(!ids.has(col.id), `duplicate id ${col.id}`); ids.add(col.id);
    assert.ok(!prefixes.has(col.prefix), `duplicate prefix ${col.prefix}`); prefixes.add(col.prefix);
    assert.ok(appIds.includes(col.app), `${col.id}: unknown app ${col.app}`);
    const statuses = new Set(col.statuses.map((item) => item.code));
    assert.ok(statuses.has(col.initial), `${col.id}: initial status missing`);
    const keys = new Set(col.fields.map((field) => field.key));
    assert.equal(keys.size, col.fields.length, `${col.id}: duplicate field keys`);
    for (const key of [...col.title, ...(col.columns ?? [])]) assert.ok(keys.has(key), `${col.id}: unknown field ${key}`);
    for (const item of col.locked ?? []) assert.ok(statuses.has(item), `${col.id}: locked status ${item}`);
    for (const move of col.transitions ?? []) {
      assert.ok(statuses.has(move.to), `${col.id}: transition target ${move.to}`);
      for (const from of move.from) assert.ok(statuses.has(from), `${col.id}: transition source ${from}`);
      for (const cap of move.caps ?? []) assert.ok(allCaps.has(cap), `${col.id}: unknown capability ${cap}`);
    }
    for (const cap of [...col.read, ...col.write]) assert.ok(allCaps.has(cap), `${col.id}: unknown capability ${cap}`);
    for (const field of col.fields) if (field.type === "select" || field.type === "multiselect") assert.ok(field.options?.length, `${col.id}.${field.key}: no options`);
  }
});

test("every application navigates only to things that exist", () => {
  assert.equal(apps.length, 18);
  assert.deepEqual(new Set(apps.map((app) => app.id)), new Set(appIds));
  for (const app of apps) {
    const navIds = new Set();
    for (const item of app.nav) {
      assert.ok(!navIds.has(item.id), `${app.id}: duplicate nav ${item.id}`); navIds.add(item.id);
      if (item.kind === "collection") {
        const col = collections.find((entry) => entry.id === item.collection);
        assert.ok(col, `${app.id}/${item.id}: unknown collection ${item.collection}`);
        for (const status of item.statuses ?? []) assert.ok(col.statuses.some((entry) => entry.code === status), `${app.id}/${item.id}: unknown status ${status}`);
      }
    }
  }
});

test("restricted HR material is not given to company administrators by default", () => {
  const admin = roles.find((role) => role.id === "org-admin");
  for (const cap of ["hr.cases", "hr.health", "hr.sensitive"]) assert.ok(!admin.caps.includes(cap), `org-admin must not hold ${cap}`);
  const cases = collections.find((col) => col.id === "employee-cases");
  assert.deepEqual(cases.read, ["hr.cases"]);
  const health = collections.find((col) => col.id === "occupational-health");
  assert.deepEqual(health.read, ["hr.health"]);
});

test("contracts must be approved before they are issued", () => {
  const contracts = collections.find((col) => col.id === "contracts");
  const issue = contracts.transitions.find((move) => move.to === "issued");
  assert.deepEqual(issue.from, ["approved"]);
  assert.ok(contracts.locked.includes("approved"));
});
