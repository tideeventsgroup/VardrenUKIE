import { z } from "zod";

/**
 * White-label configuration. Branding is presentation only: it never decides who can see data,
 * never changes status colours, and never touches originals, evidence or audit records.
 */
export const plans = ["standard", "professional", "enterprise"] as const;
export type Plan = (typeof plans)[number];

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a six digit colour such as #635BDF.");
const text = (max: number) => z.string().trim().max(max);
const url = z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(300)]);
const assetId = z.union([z.literal(""), z.uuid()]);

export const fontStacks = {
  geist: { label: "Geist (Vardren default)", css: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif" },
  system: { label: "System", css: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  humanist: { label: "Humanist", css: "'Segoe UI', Optima, Candara, 'Noto Sans', sans-serif" },
  serif: { label: "Serif", css: "Georgia, 'Times New Roman', serif" },
} as const;
export type FontKey = keyof typeof fontStacks;

/** Navigation and module names an organisation may rename. Everything else keeps its Vardren wording. */
export const labelKeys = ["occurrenceBook", "notebook", "control", "intelligence", "dispatch", "briefing", "welfare", "case", "client", "patrol", "incidents", "messages"] as const;
export type LabelKey = (typeof labelKeys)[number];
export const defaultLabels: Record<LabelKey, string> = {
  occurrenceBook: "Occurrence book", notebook: "Notebook", control: "Control room", intelligence: "Intelligence", dispatch: "Dispatch",
  briefing: "Briefing", welfare: "Welfare", case: "Case", client: "Client", patrol: "Patrols", incidents: "Incidents", messages: "Messages",
};

export const brandConfigSchema = z.object({
  appName: text(40).default(""),
  tagline: text(120).default(""),
  colours: z.object({ primary: hex.default("#635BDF"), primaryDark: hex.or(z.literal("")).default(""), secondary: hex.or(z.literal("")).default(""), accent: hex.or(z.literal("")).default("") }).default({ primary: "#635BDF", primaryDark: "", secondary: "", accent: "" }),
  font: z.enum(["geist", "system", "humanist", "serif"]).default("geist"),
  logos: z.object({ light: assetId.default(""), dark: assetId.default(""), icon: assetId.default(""), favicon: assetId.default("") }).default({ light: "", dark: "", icon: "", favicon: "" }),
  login: z.object({ headline: text(80).default(""), message: text(300).default(""), pinMessage: text(120).default("") }).default({ headline: "", message: "", pinMessage: "" }),
  showPoweredByVardren: z.boolean().default(true),
  support: z.object({ email: z.union([z.literal(""), z.email().max(200)]).default(""), phone: text(40).default(""), url: url.default(""), hours: text(120).default("") }).default({ email: "", phone: "", url: "", hours: "" }),
  legal: z.object({ privacyUrl: url.default(""), termsUrl: url.default(""), footer: text(200).default("") }).default({ privacyUrl: "", termsUrl: "", footer: "" }),
  labels: z.partialRecord(z.enum(labelKeys), text(40)).default({}),
  documents: z.object({ headerText: text(120).default(""), footerText: text(200).default(""), confidentiality: text(200).default("") }).default({ headerText: "", footerText: "", confidentiality: "" }),
  emails: z.object({ fromName: text(60).default(""), footer: text(300).default(""), signature: text(300).default("") }).default({ fromName: "", footer: "", signature: "" }),
  client: z.object({ name: text(60).default(""), logo: assetId.default(""), primary: hex.or(z.literal("")).default(""), message: text(300).default("") }).default({ name: "", logo: "", primary: "", message: "" }),
}).strict();
export type BrandConfig = z.infer<typeof brandConfigSchema>;
export const defaultBrand: BrandConfig = brandConfigSchema.parse({});

/* ---------- colour and accessibility ---------- */
const channel = (value: number) => { const v = value / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const luminance = (colour: string) => { const n = parseInt(colour.slice(1), 16); return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255); };
export const contrast = (a: string, b: string) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
/** The text colour that stays readable on a brand colour. Always computed, never chosen by the tenant. */
export const readableOn = (background: string) => (contrast(background, "#FFFFFF") >= contrast(background, "#111114") ? "#FFFFFF" : "#111114");

/** Mix toward black or white. Used to derive hover, subtle and border shades from one brand colour. */
export function mix(colour: string, target: string, amount: number) {
  const a = parseInt(colour.slice(1), 16), b = parseInt(target.slice(1), 16);
  const part = (shift: number) => Math.round(((a >> shift) & 255) * (1 - amount) + ((b >> shift) & 255) * amount);
  return `#${[16, 8, 0].map((shift) => part(shift).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

const LIGHT_SURFACE = "#FFFFFF";
const DARK_SURFACE = "#0F1011";
/** Brand colours must stay visible as interface elements (3:1) on the page surface in each theme. */
export function brandProblems(config: BrandConfig): string[] {
  const problems: string[] = [];
  const { primary, primaryDark } = config.colours;
  if (contrast(primary, LIGHT_SURFACE) < 3) problems.push("The primary colour is too light to see on a white page. Choose a darker colour (contrast at least 3:1).");
  const dark = primaryDark || primary;
  if (contrast(dark, DARK_SURFACE) < 3) problems.push(primaryDark ? "The dark-mode primary colour is too dark to see on the dark page (contrast at least 3:1)." : "The primary colour is too dark to see in dark mode. Add a lighter dark-mode primary colour.");
  for (const key of ["secondary", "accent"] as const) { const value = config.colours[key]; if (value && contrast(value, LIGHT_SURFACE) < 3) problems.push(`The ${key} colour is too light to see on a white page.`); }
  if (config.client.primary && contrast(config.client.primary, LIGHT_SURFACE) < 3) problems.push("The client portal colour is too light to see on a white page.");
  const reserved = /\b(vardren|official|police|emergency|999|112)\b/i;
  if (config.appName && /^\s*$/.test(config.appName)) problems.push("Enter an application name or leave it empty.");
  if (config.appName && reserved.test(config.appName) && !/vardren/i.test(config.appName)) problems.push("The application name cannot imply an emergency service.");
  return problems;
}

/** CSS variables for one theme. Status colours (success, warning, critical) are deliberately never set here. */
export function themeVariables(config: BrandConfig, mode: "light" | "dark"): Record<string, string> {
  const primary = mode === "dark" ? config.colours.primaryDark || config.colours.primary : config.colours.primary;
  const vars: Record<string, string> = {
    "--primary": primary,
    "--primary-foreground": readableOn(primary),
    "--primary-hover": mode === "dark" ? mix(primary, "#FFFFFF", 0.14) : mix(primary, "#000000", 0.14),
    "--primary-subtle": mode === "dark" ? mix(primary, DARK_SURFACE, 0.82) : mix(primary, "#FFFFFF", 0.9),
  };
  vars["--primary-subtle-foreground"] = mode === "dark" ? mix(primary, "#FFFFFF", 0.35) : mix(primary, "#000000", 0.2);
  return vars;
}

/* ---------- entitlements ---------- */
export type Entitlements = {
  plan: Plan;
  logo: boolean; colours: "primary" | "full"; appName: boolean; font: boolean; labels: boolean; login: boolean; documents: boolean; emails: boolean;
  clientBranding: boolean; referenceFormats: boolean; removeVardrenBranding: boolean; support: boolean;
};
export function entitlementsFor(plan: Plan): Entitlements {
  const base = { plan, logo: true, colours: "primary" as const, appName: false, font: false, labels: false, login: false, documents: false, emails: false, clientBranding: false, referenceFormats: false, removeVardrenBranding: false, support: false };
  if (plan === "standard") return base;
  if (plan === "professional") return { ...base, colours: "full", appName: true, font: true, labels: true, login: true, documents: true, emails: true, clientBranding: true, referenceFormats: true, support: true };
  return { ...base, colours: "full", appName: true, font: true, labels: true, login: true, documents: true, emails: true, clientBranding: true, referenceFormats: true, removeVardrenBranding: true, support: true };
}

/** Removes every setting the plan does not include, so a crafted request cannot buy a feature. Pure and deterministic. */
export function enforceEntitlements(config: BrandConfig, plan: Plan): { config: BrandConfig; removed: string[] } {
  const e = entitlementsFor(plan);
  const next: BrandConfig = structuredClone(config);
  const removed: string[] = [];
  const drop = (allowed: boolean, label: string, apply: () => void, present: boolean) => { if (!allowed && present) { apply(); removed.push(label); } };
  drop(e.colours === "full", "Secondary, accent and dark-mode colours", () => { next.colours.secondary = ""; next.colours.accent = ""; next.colours.primaryDark = ""; }, !!(config.colours.secondary || config.colours.accent || config.colours.primaryDark));
  drop(e.appName, "Application name", () => { next.appName = ""; next.tagline = ""; }, !!(config.appName || config.tagline));
  drop(e.font, "Typography", () => { next.font = "geist"; }, config.font !== "geist");
  drop(e.labels, "Custom terminology", () => { next.labels = {}; }, Object.keys(config.labels).length > 0);
  drop(e.login, "Sign-in branding", () => { next.login = { headline: "", message: "", pinMessage: "" }; }, !!(config.login.headline || config.login.message || config.login.pinMessage));
  drop(e.documents, "Document branding", () => { next.documents = { headerText: "", footerText: "", confidentiality: "" }; }, !!(config.documents.headerText || config.documents.footerText || config.documents.confidentiality));
  drop(e.emails, "Email branding", () => { next.emails = { fromName: "", footer: "", signature: "" }; }, !!(config.emails.fromName || config.emails.footer || config.emails.signature));
  drop(e.clientBranding, "Client portal branding", () => { next.client = { name: "", logo: "", primary: "", message: "" }; }, !!(config.client.name || config.client.logo || config.client.primary || config.client.message));
  drop(e.support, "Support and legal details", () => { next.support = { email: "", phone: "", url: "", hours: "" }; next.legal = { privacyUrl: "", termsUrl: "", footer: "" }; }, !!(config.support.email || config.support.phone || config.support.url || config.support.hours || config.legal.privacyUrl || config.legal.termsUrl || config.legal.footer));
  drop(e.removeVardrenBranding, "Removing Powered by Vardren", () => { next.showPoweredByVardren = true; }, !config.showPoweredByVardren);
  drop(e.logo, "Logos", () => { next.logos = { light: "", dark: "", icon: "", favicon: "" }; }, false);
  return { config: next, removed };
}

/* ---------- reference formats ---------- */
export const referenceTokens = ["{TYPE}", "{ORG}", "{SITE}", "{YEAR}", "{SEQ}"] as const;
export const referenceFormatSchema = z.object({
  recordType: z.string().regex(/^([A-Z]{3}|\*)$/),
  template: z.string().regex(/^[A-Za-z0-9{}/_.-]{5,60}$/, "Use letters, numbers and / _ . - only."),
  sequenceLength: z.number().int().min(4).max(9),
  orgCode: z.union([z.literal(""), z.string().regex(/^[A-Z0-9]{2,6}$/)]).default(""),
});
export type ReferenceFormat = z.infer<typeof referenceFormatSchema>;
export const defaultTemplate = "{TYPE}-{ORG}-{YEAR}-{SEQ}";

export function referenceTemplateProblem(template: string): string | null {
  if (!template.includes("{SEQ}")) return "A reference format must include {SEQ}, the counter that keeps references unique.";
  if (!template.includes("{TYPE}")) return "A reference format must include {TYPE}, so the record type is always clear.";
  const unknown = (template.match(/\{[^}]*\}/g) ?? []).filter((token) => !(referenceTokens as readonly string[]).includes(token));
  if (unknown.length) return `Unknown placeholder ${unknown[0]}. Use ${referenceTokens.join(", ")}.`;
  if (/\{SEQ\}.*\{SEQ\}|\{TYPE\}.*\{TYPE\}/.test(template)) return "Use each of {TYPE} and {SEQ} once.";
  return null;
}
/** Live example for the designer. The server allocator performs the real, atomic numbering. */
export function previewReference(template: string, sequenceLength: number, values: { type: string; org: string; site: string; year: number; sequence: number }) {
  return template.replace("{TYPE}", values.type).replace("{ORG}", values.org).replace("{SITE}", values.site).replace("{YEAR}", String(values.year)).replace("{SEQ}", String(values.sequence).padStart(sequenceLength, "0"));
}
/** Matches both the legacy fixed format and any custom one: a loose lookup shape for typing references into search boxes. */
export const looseReferencePattern = /^[A-Za-z0-9][A-Za-z0-9/_.-]{3,59}$/;
