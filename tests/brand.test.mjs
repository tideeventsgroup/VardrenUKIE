import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  brandConfigSchema, brandProblems, contrast, readableOn, themeVariables, entitlementsFor, enforceEntitlements, defaultBrand,
  referenceTemplateProblem, previewReference, mix,
} from "../src/domain/brand.ts";
import { imageInfo } from "../src/lib/image-size.ts";

const full = (over = {}) => brandConfigSchema.parse({
  appName: "Harbour Guard", tagline: "Safe ports", colours: { primary: "#0B5FA5", primaryDark: "#6CB4F0", secondary: "#222222", accent: "#C2410C" }, font: "serif",
  login: { headline: "Welcome", message: "m", pinMessage: "p" }, showPoweredByVardren: false, labels: { control: "Ops room" },
  documents: { headerText: "H", footerText: "F", confidentiality: "C" }, emails: { fromName: "HG", footer: "f", signature: "s" },
  support: { email: "a@b.co", phone: "1", url: "https://x.co", hours: "9-5" }, legal: { privacyUrl: "https://x.co/p", termsUrl: "", footer: "" },
  client: { name: "Client", logo: "", primary: "#0B5FA5", message: "hi" }, ...over,
});

test("colours: text on the brand colour is always readable and chosen by Vardren", () => {
  assert.equal(readableOn("#FFFFFF"), "#111114");
  assert.equal(readableOn("#0B5FA5"), "#FFFFFF");
  for (const colour of ["#635BDF", "#FFD400", "#00A86B", "#222222", "#E11D48"]) assert.ok(contrast(colour, readableOn(colour)) >= 4.5, colour);
});

test("colours: a brand colour too pale for white pages, or too dark for dark mode, is a problem", () => {
  assert.ok(brandProblems(full({ colours: { primary: "#FFE066", primaryDark: "", secondary: "", accent: "" } })).length > 0);
  assert.ok(brandProblems(full({ colours: { primary: "#111111", primaryDark: "", secondary: "", accent: "" } })).some((p) => /dark mode/.test(p)));
  assert.deepEqual(brandProblems(full()), []);
  assert.deepEqual(brandProblems(defaultBrand), []);
});

test("theme variables never set status, focus or emergency colours", () => {
  for (const mode of ["light", "dark"]) {
    const keys = Object.keys(themeVariables(full(), mode));
    assert.ok(keys.every((key) => key.startsWith("--primary")), keys.join());
    assert.ok(!keys.some((key) => /critical|warning|success|focus|danger/.test(key)));
  }
  assert.equal(mix("#000000", "#FFFFFF", 0.5), "#808080");
});

test("config schema rejects unknown fields, bad colours and non-https links", () => {
  assert.throws(() => brandConfigSchema.parse({ organizationId: "x" }));
  assert.throws(() => brandConfigSchema.parse({ colours: { primary: "red" } }));
  assert.throws(() => brandConfigSchema.parse({ support: { url: "http://insecure.example" } }));
  assert.throws(() => brandConfigSchema.parse({ support: { url: "javascript:alert(1)" } }));
  assert.throws(() => brandConfigSchema.parse({ labels: { notAKey: "x" } }));
  assert.throws(() => brandConfigSchema.parse({ logos: { light: "../../etc/passwd" } }));
});

test("entitlements: standard keeps only a logo and the primary colour, and cannot hide Powered by Vardren", () => {
  const { config, removed } = enforceEntitlements(full(), "standard");
  assert.equal(config.appName, ""); assert.equal(config.font, "geist"); assert.deepEqual(config.labels, {});
  assert.equal(config.colours.primary, "#0B5FA5"); assert.equal(config.colours.secondary, ""); assert.equal(config.colours.primaryDark, "");
  assert.equal(config.showPoweredByVardren, true); assert.equal(config.client.name, ""); assert.equal(config.emails.footer, "");
  assert.ok(removed.length >= 6);
});

test("entitlements: professional cannot remove Powered by Vardren; enterprise can; nothing is lost on enterprise", () => {
  assert.equal(enforceEntitlements(full(), "professional").config.showPoweredByVardren, true);
  assert.equal(enforceEntitlements(full(), "professional").config.appName, "Harbour Guard");
  const enterprise = enforceEntitlements(full(), "enterprise");
  assert.equal(enterprise.config.showPoweredByVardren, false); assert.deepEqual(enterprise.removed, []);
  assert.deepEqual(enterprise.config, full());
  assert.equal(entitlementsFor("standard").referenceFormats, false); assert.equal(entitlementsFor("professional").referenceFormats, true);
});

test("entitlements: enforcement is idempotent and never mutates its input", () => {
  const input = full(), copy = structuredClone(input);
  const once = enforceEntitlements(input, "standard").config;
  assert.deepEqual(input, copy);
  assert.deepEqual(enforceEntitlements(once, "standard").config, once);
});

test("reference templates: must include TYPE and SEQ, known placeholders only", () => {
  assert.equal(referenceTemplateProblem("{TYPE}-{ORG}-{YEAR}-{SEQ}"), null);
  assert.equal(referenceTemplateProblem("{ORG}/{TYPE}/{SITE}/{SEQ}"), null);
  assert.match(referenceTemplateProblem("{TYPE}-{ORG}"), /SEQ/);
  assert.match(referenceTemplateProblem("{ORG}-{SEQ}"), /TYPE/);
  assert.match(referenceTemplateProblem("{TYPE}-{COLOUR}-{SEQ}"), /Unknown placeholder/);
  assert.match(referenceTemplateProblem("{TYPE}-{SEQ}-{SEQ}"), /once/);
  assert.equal(previewReference("{TYPE}-{ORG}-{YEAR}-{SEQ}", 6, { type: "INC", org: "OCS", site: "HQ", year: 2026, sequence: 142 }), "INC-OCS-2026-000142");
});

test("image sniffing accepts PNG, JPEG and WebP by bytes and refuses SVG and scripts", () => {
  const png = new Uint8Array(33); png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 64, 0, 0, 0, 32]);
  assert.deepEqual(imageInfo(png), { type: "image/png", width: 64, height: 32 });
  assert.equal(imageInfo(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')), null);
  assert.equal(imageInfo(new TextEncoder().encode("<html><script>")), null);
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0, 48, 0, 96, 3, 1, 0x22, 0, 2, 0x11, 0, 3, 0x11, 0]);
  assert.deepEqual(imageInfo(jpeg), { type: "image/jpeg", width: 96, height: 48 });
});

test("the migration keeps branding off the data path: service role only, history immutable, one live version", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261214010000_white_label.sql", import.meta.url), "utf8");
  for (const table of ["tenant_entitlements", "tenant_brand_versions", "tenant_brand_assets", "tenant_brand_audit", "tenant_reference_formats"]) {
    assert.match(sql, new RegExp(`alter table public.${table} enable row level security`));
    assert.match(sql, new RegExp(`revoke all on [^;]*public.${table}`));
  }
  assert.doesNotMatch(sql, /grant [^;]*to (anon|authenticated)/i);
  assert.match(sql, /tenant_brand_one_published/); assert.match(sql, /Published branding versions cannot be changed/);
  assert.match(sql, /Branding history is append-only/);
  assert.doesNotMatch(sql, /drop table|truncate/i);
});

test("server brand module: organisation always comes from the session, never from request input", () => {
  const server = readFileSync(new URL("../src/server/brand.ts", import.meta.url), "utf8");
  assert.doesNotMatch(server, /organizationId:\s*z\./); assert.doesNotMatch(server, /body\.organi/);
  assert.match(server, /requireStepUp/); assert.match(server, /enforceEntitlements/);
  const asset = readFileSync(new URL("../src/app/api/brand/asset/route.ts", import.meta.url), "utf8");
  assert.match(asset, /requireCapability\(ctx, "admin"\)/); assert.match(asset, /asset\.organization_id/);
  const pub = readFileSync(new URL("../src/app/api/brand/public/route.ts", import.meta.url), "utf8");
  assert.doesNotMatch(pub, /full_name|site_ids|sites/);
});
