/**
 * Opero Records: one record per real-world person, vehicle, location, organisation or item of property,
 * linked to every incident, notebook entry, statement and evidence item they appear in.
 * Modelled on how police records systems (NEC Connect, Niche RMS) keep a single "POLE" record
 * (People, Objects, Locations, Events), adapted for private security companies. Fictional data only.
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

export const records: MasterRecord[] = [
  {
    id: "r-per-0412", ref: "PER-0412", kind: "person", title: "Unidentified male UM-0412", subtitle: "White male, 30–40, approx 180cm, slim build", legacyId: "p1",
    fields: [["Description", "White male, 30–40, approx 180cm, slim build, short dark hair. Last seen in grey hooded top with a black holdall."], ["Name", "Not known"], ["Aliases", "None recorded"], ["Photo", "Authorised CCTV still, 14 Nov 2026"]],
    flags: [
      { id: "f1", label: "Excluded", tone: "critical", note: "EXC-2026-0188, Queensgate (all units) until 13 Nov 2027", from: "2026-11-14", until: "2027-11-13", by: "D. Reid" },
      { id: "f2", label: "Known to police", tone: "info", note: "Police Scotland asked to be told of sightings (ref PS-2026-104221)", from: "2026-11-20", until: "2027-02-20", by: "P. Sandhu" },
    ],
    involvements: [
      { recordRef: "INC-QGT-2026-04821", recordType: "Incident", role: "Subject", at: T("14:05"), summary: "Theft from Unit 14 (pharmacy)" },
      { recordRef: "NB-4417-0095", recordType: "Notebook entry", role: "Subject", at: T("14:06"), summary: "Observed male in Unit 14 taking fragrance sets" },
      { recordRef: "EVD-QGT-0093", recordType: "Evidence", role: "Subject", at: T("14:05"), summary: "Cam 04 east mall 14:05–14:20" },
      { recordRef: "INC-QGT-2026-04702", recordType: "Incident", role: "Subject", at: T("11:20", "02"), summary: "Theft from Unit 9" },
      { recordRef: "EXC-2026-0188", recordType: "Exclusion", role: "Subject", at: "2026-11-14T15:20:00Z", summary: "Exclusion notice served in person" },
      { recordRef: "INT-EAST-0931", recordType: "Intelligence", role: "Subject", at: T("08:30"), summary: "Group targeting fragrance counters" },
    ],
    associates: [{ ref: "VEH-0091", relation: "Seen getting into" }, { ref: "PER-0420", relation: "Seen with" }],
    info: "observed", source: "Meridian Security · Queensgate", review: "2027-03-05", access: "restricted", created: "2026-11-02T11:40:00Z",
  },
  {
    id: "r-per-0388", ref: "PER-0388", kind: "person", title: "Jamie CARMICHAEL", subtitle: "White male, 25–30, approx 175cm, tattoo on left hand", legacyId: "p2",
    fields: [["Name", "Jamie Carmichael"], ["Date of birth", "Not recorded"], ["Description", "White male, 25–30, approx 175cm, tattoo on left hand."], ["Aliases", "JC"]],
    flags: [
      { id: "f3", label: "Violence towards staff", tone: "critical", note: "Punched a door supervisor at The Lantern Bar, 29 Nov", from: "2026-11-29", until: "2027-05-29", by: "K. Doyle" },
      { id: "f4", label: "Excluded", tone: "critical", note: "EXC-2026-0171, Tollcross BID licensed premises until 29 Apr 2027", from: "2026-10-30", until: "2027-04-29", by: "K. Doyle" },
    ],
    involvements: [
      { recordRef: "INC-TCS-2026-00701", recordType: "Incident", role: "Subject", at: T("23:10", "29"), summary: "Assault on door supervisor, The Lantern Bar" },
      { recordRef: "EXC-2026-0171", recordType: "Exclusion", role: "Subject", at: "2026-10-30T22:00:00Z", summary: "Exclusion notice served" },
    ],
    associates: [], info: "verified", source: "Meridian Security · Tollcross", review: "2027-01-14", access: "restricted", created: "2026-10-30T22:05:00Z",
  },
  {
    id: "r-per-0431", ref: "PER-0431", kind: "person", title: "Jamie CARMICHEL", subtitle: "Male, mid 20s, hand tattoo",
    fields: [["Name", "Jamie Carmichel (spelling as given)"], ["Description", "Male, mid 20s, tattoo on hand."]],
    flags: [],
    involvements: [{ recordRef: "INC-TCS-2026-00733", recordType: "Incident", role: "Subject", at: T("00:20", "04"), summary: "Refused entry, Vault nightclub" }],
    associates: [], info: "reported", source: "Meridian Security · Tollcross", review: "2027-06-04", access: "restricted", created: "2026-12-04T00:31:00Z",
  },
  {
    id: "r-per-0420", ref: "PER-0420", kind: "person", title: "Unidentified female UF-0420", subtitle: "Female, 20–30, long red hair, green parka", legacyId: "p3",
    fields: [["Description", "Female, 20–30, long red hair, green parka."], ["Name", "Not known"]],
    flags: [],
    involvements: [{ recordRef: "INT-EAST-0931", recordType: "Intelligence", role: "Subject", at: T("13:30", "04"), summary: "Reported by Harbourside Retail" }],
    associates: [{ ref: "PER-0412", relation: "Seen with" }], info: "reported", source: "Partner organisation · Harbourside Retail", review: "2026-12-19", access: "restricted", created: "2026-12-04T14:00:00Z",
  },
  {
    id: "r-per-0433", ref: "PER-0433", kind: "person", title: "Sarah Jane LYONS", subtitle: "Store manager, Unit 14 (pharmacy)",
    fields: [["Name", "Sarah Jane Lyons"], ["Occupation", "Store manager, Unit 14 (pharmacy)"], ["Contact", "Held in restricted contact record"]],
    flags: [],
    involvements: [
      { recordRef: "INC-QGT-2026-04821", recordType: "Incident", role: "Complainer", at: T("14:08"), summary: "Reported the theft" },
      { recordRef: "EVD-QGT-0104", recordType: "Evidence", role: "Owner", at: T("15:05"), summary: "Uploaded till camera footage" },
    ],
    associates: [{ ref: "ORG-0031", relation: "Works for" }], info: "verified", source: "Meridian Security · Queensgate", review: "2027-12-05", access: "standard", created: "2026-12-05T14:10:00Z",
  },
  {
    id: "r-per-0434", ref: "PER-0434", kind: "person", title: "Bilal AHMED", subtitle: "Sales assistant, Unit 14",
    fields: [["Name", "Bilal Ahmed"], ["Occupation", "Sales assistant, Unit 14"], ["Contact", "Held in restricted contact record"]],
    flags: [],
    involvements: [
      { recordRef: "INC-QGT-2026-04821", recordType: "Incident", role: "Witness", at: T("14:08"), summary: "Saw the male leave" },
      { recordRef: "STM-QGT-0219", recordType: "Statement", role: "Witness", at: T("12:05"), summary: "Statement by telephone, awaiting signature" },
    ],
    associates: [{ ref: "ORG-0031", relation: "Works for" }], info: "verified", source: "Meridian Security · Queensgate", review: "2027-12-05", access: "standard", created: "2026-12-05T14:10:00Z",
  },
  {
    id: "r-veh-0091", ref: "VEH-0091", kind: "vehicle", title: "SK19 XPL", subtitle: "Silver Ford Focus", legacyId: "v1",
    fields: [["Registration", "SK19 XPL"], ["Make and model", "Ford Focus"], ["Colour", "Silver"], ["Notes", "Seen twice in connection with fragrance thefts"]],
    flags: [{ id: "f5", label: "Known to police", tone: "info", note: "Report sightings to control", from: "2026-11-28", until: "2027-02-28", by: "Intelligence Unit" }],
    involvements: [
      { recordRef: "INC-QGT-2026-04702", recordType: "Incident", role: "Vehicle used", at: T("13:58"), summary: "Seen in car park L2 after theft" },
      { recordRef: "INT-EAST-0931", recordType: "Intelligence", role: "Vehicle used", at: T("08:30"), summary: "Group targeting fragrance counters" },
    ],
    associates: [{ ref: "PER-0412", relation: "Used by" }], info: "reported", source: "Meridian Security · Queensgate", review: "2027-02-28", access: "restricted", created: "2026-11-28T09:00:00Z",
  },
  {
    id: "r-veh-0102", ref: "VEH-0102", kind: "vehicle", title: "SF71 KDA", subtitle: "Black Vauxhall Corsa", legacyId: "v2",
    fields: [["Registration", "SF71 KDA"], ["Make and model", "Vauxhall Corsa"], ["Colour", "Black"]],
    flags: [],
    involvements: [{ recordRef: "INC-MPR-2026-01177", recordType: "Incident", role: "Vehicle used", at: T("22:40", "03"), summary: "Parked at Unit 3 before alarm" }],
    associates: [], info: "observed", source: "Meridian Security · Patrol", review: "2027-03-03", access: "restricted", created: "2026-12-03T22:50:00Z",
  },
  {
    id: "r-loc-0014", ref: "LOC-0014", kind: "location", title: "Unit 14 (pharmacy), Queensgate", subtitle: "East mall, ground floor",
    fields: [["Site", "Queensgate Shopping Centre"], ["Zone", "East mall"], ["What3words", "///fictional.unit.fourteen"], ["Access", "Store shutter; staff door via service corridor B"]],
    flags: [{ id: "f6", label: "Repeat location", tone: "warning", note: "4 thefts in the last 28 days", from: "2026-12-05", until: "2027-01-02", by: "System" }],
    involvements: [
      { recordRef: "INC-QGT-2026-04821", recordType: "Incident", role: "Location of incident", at: T("14:05"), summary: "Theft from Unit 14 (pharmacy)" },
      { recordRef: "INC-QGT-2026-04702", recordType: "Incident", role: "Location of incident", at: T("11:20", "02"), summary: "Theft (fragrance)" },
    ],
    associates: [{ ref: "ORG-0031", relation: "Occupied by" }], info: "verified", source: "Site survey", review: "2027-12-01", access: "standard", created: "2026-01-10T09:00:00Z",
  },
  {
    id: "r-loc-0201", ref: "LOC-0201", kind: "location", title: "Unit 3, Hillend Estate", subtitle: "Industrial unit · mobile patrol route A",
    fields: [["Client", "Fictional Logistics Ltd"], ["Keyholding", "Key K-118, alarm code held by control"], ["Hazards", "Unlit yard, guard dog on site after 22:00"]],
    flags: [{ id: "f7", label: "Staff safety", tone: "warning", note: "Unlit yard. Patrol officers to use torch and keep control informed", from: "2026-09-01", until: "2027-09-01", by: "Ops manager" }],
    involvements: [{ recordRef: "INC-MPR-2026-01177", recordType: "Incident", role: "Location of incident", at: T("22:40", "03"), summary: "Alarm activation, door forced" }],
    associates: [{ ref: "VEH-0102", relation: "Vehicle seen at" }], info: "verified", source: "Client site pack", review: "2027-09-01", access: "standard", created: "2025-09-01T09:00:00Z",
  },
  {
    id: "r-org-0031", ref: "ORG-0031", kind: "organisation", title: "Unit 14 Pharmacy (fictional)", subtitle: "Tenant, Queensgate Shopping Centre",
    fields: [["Type", "Retail tenant"], ["Contact", "Store manager (PER-0433)"], ["Shares evidence", "Yes, by secure upload link"]],
    flags: [],
    involvements: [{ recordRef: "INC-QGT-2026-04821", recordType: "Incident", role: "Store", at: T("14:05"), summary: "Victim of theft" }],
    associates: [{ ref: "LOC-0014", relation: "Occupies" }], info: "verified", source: "Client tenant list", review: "2027-12-01", access: "standard", created: "2026-01-10T09:00:00Z",
  },
  {
    id: "r-org-0002", ref: "ORG-0002", kind: "organisation", title: "Queensgate Estates (fictional)", subtitle: "Client · Queensgate Shopping Centre",
    fields: [["Type", "Client"], ["Contract", "Manned guarding, 24/7"], ["Reports", "Weekly incident summary, Monday 09:00"]],
    flags: [], involvements: [], associates: [{ ref: "ORG-0031", relation: "Landlord of" }], info: "verified", source: "Contract", review: "2027-06-30", access: "standard", created: "2025-07-01T09:00:00Z",
  },
  {
    id: "r-prp-0077", ref: "PRP-0077", kind: "property", title: "6 × fragrance gift sets", subtitle: "Recovered stolen goods · value £184.00",
    fields: [["Description", "Six boxed fragrance gift sets, Unit 14 stock labels"], ["Value", "£184.00 (till receipt EVD-QGT-0096)"], ["Owner", "Unit 14 Pharmacy (ORG-0031)"]],
    flags: [],
    involvements: [{ recordRef: "INC-QGT-2026-04821", recordType: "Incident", role: "Item recovered", at: T("14:21"), summary: "Recovered at Unit 16 after male dropped bag" }],
    associates: [{ ref: "ORG-0031", relation: "Owned by" }], info: "verified", source: "Meridian Security · Queensgate", review: "2027-01-05", access: "standard", created: "2026-12-05T14:25:00Z",
    property: { status: "In store", storage: "Security control room, evidence locker 2", seal: "SB-0049182", txns: [
      { at: T("14:24"), action: "Recovered at Unit 16 and photographed (EVD-QGT-0094)", by: "D. Reid" },
      { at: T("14:31"), action: "Sealed in bag SB-0049182 and booked into evidence locker 2", by: "D. Reid", signedBy: "D. Reid" },
    ] },
  },
  {
    id: "r-prp-0078", ref: "PRP-0078", kind: "property", title: "Black leather wallet", subtitle: "Lost property · found in food court",
    fields: [["Description", "Black leather wallet, bank card in name of K. Patel, £20 cash"], ["Found", "Food court, table 12, 12:40"], ["Finder", "Cleaner, Queensgate facilities"]],
    flags: [],
    involvements: [], associates: [], info: "verified", source: "Meridian Security · Queensgate", review: "2027-01-05", access: "standard", created: "2026-12-05T12:45:00Z",
    property: { status: "In store", storage: "Security control room, lost property safe", txns: [{ at: T("12:45"), action: "Handed in by finder, contents counted in front of finder (£20)", by: "A. Mensah", signedBy: "Finder" }] },
  },
  {
    id: "r-prp-0079", ref: "PRP-0079", kind: "property", title: "14 × counterfeit wristbands", subtitle: "Seized at Gate B · Riverside Arena",
    fields: [["Description", "Green wristbands without holographic strip"], ["Seized from", "Attendees at Gate B search point"]],
    flags: [],
    involvements: [], associates: [], info: "verified", source: "Meridian Events · Riverside Arena", review: "2027-01-05", access: "standard", created: "2026-12-04T19:30:00Z",
    property: { status: "Handed to police", storage: "—", seal: "SB-0049133", txns: [
      { at: T("19:30", "04"), action: "Seized at Gate B and sealed", by: "L. Kowalski", signedBy: "L. Kowalski" },
      { at: T("21:05", "04"), action: "Handed to PC 4410 (Police Scotland), ref PS-2026-118790", by: "L. Kowalski", signedBy: "PC 4410" },
    ] },
  },
];

/** Problem-solving plans: group repeat incidents, people and places with objectives and actions (NEC "Proactive Management Plans"). */
export type Problem = { id: string; ref: string; title: string; siteId: string; owner: string; status: "open" | "monitoring" | "closed"; opened: string; review: string; summary: string; objectives: string[]; actions: { id: string; text: string; owner: string; due: string; done: boolean }[]; links: string[]; incidents: string[] };
export const problems: Problem[] = [
  {
    id: "pb1", ref: "PRB-QGT-0007", title: "Repeat fragrance theft, east mall", siteId: "s-qgt", owner: "P. Sandhu", status: "open", opened: "2026-11-20", review: "2026-12-12",
    summary: "Four thefts of fragrance gift sets from Units 9 and 14 in 28 days, most between 13:30 and 15:00. Same male (PER-0412) linked to two.",
    objectives: ["Reduce fragrance thefts in the east mall by half over 4 weeks", "Identify UM-0412 and pass to police", "Get store CCTV within 1 hour of any theft"],
    actions: [
      { id: "a1", text: "Extra patrol of east mall 13:00–15:30 daily", owner: "Queensgate team", due: "2026-12-19", done: false },
      { id: "a2", text: "Brief Unit 9 and Unit 14 staff with UM-0412 description", owner: "D. Reid", due: "2026-12-06", done: true },
      { id: "a3", text: "Ask Unit 14 to move gift sets behind the counter", owner: "P. Sandhu", due: "2026-12-08", done: false },
      { id: "a4", text: "Share CCTV stills with Police Scotland (PS-2026-104221)", owner: "P. Sandhu", due: "2026-12-07", done: false },
    ],
    links: ["PER-0412", "PER-0420", "VEH-0091", "LOC-0014", "ORG-0031"], incidents: ["INC-QGT-2026-04821", "INC-QGT-2026-04702"],
  },
  {
    id: "pb2", ref: "PRB-TCS-0003", title: "Violence at closing time, Tollcross", siteId: "s-tcs", owner: "K. Doyle", status: "monitoring", opened: "2026-10-01", review: "2026-12-31",
    summary: "Assaults on door staff between 02:30 and 03:15 at taxi rank and venue exits.",
    objectives: ["No assaults on staff at closing for 4 weekends"], actions: [{ id: "a5", text: "Taxi marshals at rank 02:00–03:30 Fri and Sat", owner: "Tollcross BID", due: "2026-12-31", done: true }],
    links: ["PER-0388"], incidents: ["INC-TCS-2026-00733"],
  },
];

/** Supervisor review (quality check) before a record is final. */
export type Review = { id: string; recordRef: string; recordType: "Incident" | "Statement" | "Notebook entry" | "Exclusion"; title: string; by: string; submitted: string; siteId: string; checks: string[]; state: "awaiting" | "approved" | "returned"; note?: string };
export const reviews: Review[] = [
  { id: "rv1", recordRef: "INC-QGT-2026-04821", recordType: "Incident", title: "Theft from Unit 14 (pharmacy)", by: "D. Reid", submitted: T("15:40"), siteId: "s-qgt", checks: ["Subject linked to person record PER-0412", "Store CCTV in Opero Evidence", "Recovered property booked in (PRP-0077)", "Witness statement outstanding (Bilal Ahmed, awaiting signature)"], state: "awaiting" },
  { id: "rv2", recordRef: "INC-QGT-2026-04819", recordType: "Incident", title: "Group causing nuisance, food court", by: "A. Mensah", submitted: T("13:10"), siteId: "s-qgt", checks: ["No people linked", "No location linked"], state: "awaiting" },
  { id: "rv3", recordRef: "EXC-2026-0195", recordType: "Exclusion", title: "Exclusion request, UF-0420", by: "D. Reid", submitted: T("16:30", "04"), siteId: "s-qgt", checks: ["Reason: theft (alleged)", "Information is reported only, not verified", "Not yet served"], state: "awaiting" },
];

/** Tasks a record creates when it is approved (NEC: "each new record gets to work immediately, triggering tasks"). */
export const TRIGGERS: Record<string, string[]> = {
  Theft: ["Ask the store for CCTV within 1 hour", "Check Opero Records for the subject's description", "Consider an exclusion notice", "Send the weekly client summary entry"],
  Assault: ["Check welfare of staff involved", "Preserve body-worn video", "Review flags on the subject's record"],
  default: ["Check people and places are linked to Opero Records"],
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
