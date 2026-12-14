/**
 * Vardren Records: one record per real-world person, vehicle, location, organisation or item of property,
 * linked to every incident, notebook entry, statement and evidence item they appear in.
 * Modelled on how police records systems (NEC Connect, Niche RMS) keep a single "POLE" record
 * (People, Objects, Locations, Events), adapted for private security companies.
 */
import type { RecordInfo } from "./ops";

export type MasterKind = "person" | "vehicle" | "location" | "organisation" | "property";
export const kindLabel: Record<MasterKind, string> = { person: "Person", vehicle: "Vehicle", location: "Location", organisation: "Organisation", property: "Property" };
export const kindPrefix: Record<MasterKind, string> = { person: "PER", vehicle: "VEH", location: "LOC", organisation: "ORG", property: "PRP" };

/** Warning markers. They show on every screen where the record appears, and expire unless reviewed. */
export type Flag = { id: string; label: string; tone: "critical" | "warning" | "info"; note: string; from: string; until: string; by: string };
export const FLAG_TYPES: { label: string; tone: Flag["tone"]; hint: string }[] = [
  { label: "Violence towards staff", tone: "critical", hint: "Physical violence or credible threats to staff" },
  { label: "Excluded", tone: "critical", hint: "Active exclusion notice (set automatically from Exclusions)" },
  { label: "Weapon seen", tone: "critical", hint: "Weapon seen or reported. Do not approach alone" },
  { label: "Vulnerable", tone: "warning", hint: "Needs extra care: age, health, intoxication, safeguarding" },
  { label: "Repeat location", tone: "warning", hint: "Three or more incidents in 28 days" },
  { label: "Known to police", tone: "info", hint: "Police have asked to be told of sightings" },
  { label: "Staff safety", tone: "warning", hint: "Lone working or access hazard at this location" },
];

/** The part a record played in an event. Roles are the security-company equivalent of police involvement types. */
export type Role = "Subject" | "Complainer" | "Witness" | "Reporting person" | "Staff member" | "Owner" | "Finder" | "Vehicle used" | "Location of incident" | "Store" | "Client" | "Item stolen" | "Item recovered" | "Item found";
export type Involvement = { recordRef: string; recordType: "Incident" | "Notebook entry" | "Statement" | "Evidence" | "Exclusion" | "Intelligence"; role: Role; at: string; summary: string };
export type Txn = { at: string; action: string; by: string; signedBy?: string };

export type MasterRecord = {
  id: string; ref: string; kind: MasterKind; title: string; subtitle: string;
  fields: [string, string][]; flags: Flag[]; involvements: Involvement[]; associates: { ref: string; relation: string }[];
  info: RecordInfo; source: string; review: string; access: "standard" | "restricted"; created: string;
  mergedInto?: string; legacyId?: string;
  /** Property only */
  property?: { status: "In store" | "Checked out" | "Returned to owner" | "Handed to police" | "Disposed"; storage: string; seal?: string; txns: Txn[] };
};

const T = (hm: string, d = "05") => `2026-12-${d}T${hm}:00Z`;

export const records: MasterRecord[] = [];

/** Problem-solving plans: group repeat incidents, people and places with objectives and actions (NEC "Proactive Management Plans"). */
export type Problem = { id: string; ref: string; title: string; siteId: string; owner: string; status: "open" | "monitoring" | "closed"; opened: string; review: string; summary: string; objectives: string[]; actions: { id: string; text: string; owner: string; due: string; done: boolean }[]; links: string[]; incidents: string[] };
export const problems: Problem[] = [];

/** Supervisor review (quality check) before a record is final. */
export type Review = { id: string; recordRef: string; recordType: "Incident" | "Statement" | "Notebook entry" | "Exclusion"; title: string; by: string; submitted: string; siteId: string; checks: string[]; state: "awaiting" | "approved" | "returned"; note?: string };
export const reviews: Review[] = [];

/** Tasks a record creates when it is approved (NEC: "each new record gets to work immediately, triggering tasks"). */
export const TRIGGERS: Record<string, string[]> = {
  Theft: ["Ask the store for CCTV within 1 hour", "Check Vardren Records for the subject's description", "Consider an exclusion notice", "Send the weekly client summary entry"],
  Assault: ["Check welfare of staff involved", "Preserve body-worn video", "Review flags on the subject's record"],
  default: ["Check people and places are linked to Vardren Records"],
};

/** Standard reports (both products ship hundreds; these are the security-company essentials). */
export const REPORTS = [
  { id: "rep1", name: "Client incident summary", desc: "Every incident at the client's sites, by category, with outcomes. Shareable PDF.", schedule: "Weekly, Monday 09:00 to Queensgate Estates" },
  { id: "rep2", name: "Repeat locations", desc: "Places with 3 or more incidents in 28 days.", schedule: "Daily, 07:00 to supervisors" },
  { id: "rep3", name: "Flags due for review", desc: "Warning markers that expire in the next 14 days.", schedule: "Weekly, Friday" },
  { id: "rep4", name: "Property in store", desc: "Lost, recovered and seized property with time held and storage location.", schedule: "Weekly, Friday" },
  { id: "rep5", name: "Records awaiting review", desc: "Incidents, statements and exclusions waiting for a supervisor.", schedule: "Live" },
  { id: "rep6", name: "Possible duplicate records", desc: "People and vehicles that may be the same, for merging.", schedule: "Weekly, Monday" },
];

/** Simple "sounds like" key so CARMICHEL finds CARMICHAEL. Real build would use a proper phonetic and fuzzy match. */
export function soundsLike(s: string) {
  const w = s.toUpperCase().replace(/[^A-Z]/g, "");
  if (!w) return "";
  const map: Record<string, string> = { B: "1", F: "1", P: "1", V: "1", C: "2", G: "2", J: "2", K: "2", Q: "2", S: "2", X: "2", Z: "2", D: "3", T: "3", L: "4", M: "5", N: "5", R: "6" };
  let out = w[0]; let last = map[w[0]] ?? "";
  for (const ch of w.slice(1)) { const c = map[ch] ?? ""; if (c && c !== last) out += c; if (ch !== "H" && ch !== "W") last = c; }
  return (out + "000").slice(0, 4);
}
export function matchScore(query: string, r: MasterRecord) {
  const q = query.trim().toUpperCase(); if (!q) return 0;
  const hay = `${r.ref} ${r.title} ${r.subtitle} ${r.fields.map((f) => f[1]).join(" ")}`.toUpperCase();
  if (hay.includes(q)) return 2;
  const qk = q.split(/\s+/).map(soundsLike); const hk = hay.split(/\s+/).map(soundsLike);
  return qk.every((k) => k && hk.includes(k)) ? 1 : 0;
}
