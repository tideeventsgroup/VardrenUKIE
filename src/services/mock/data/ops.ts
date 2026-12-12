import type { JurisdictionId } from "@/config/jurisdictions";
/* Fictional demonstration data for the Opero prototype. All names, places and references are invented. */
import type { EnvironmentId } from "@/config/environments";
import type { RoleId, Capability } from "@/config/roles";

export const ORG = { id: "org-meridian", name: "Meridian Operations Group", tenants: ["Meridian Security", "Meridian Events", "Meridian Medical Services"] };

export type SiteRec = { id: string; name: string; code: string; env: EnvironmentId; client: string; address: string; zones: string[]; jurisdiction: JurisdictionId; town: string };
export const sites: SiteRec[] = [
  { id: "s-qgt", name: "Queensgate Shopping Centre", code: "QGT", env: "retail", client: "Queensgate Estates", address: "Queensgate, Glasgow G1 (fictional)", zones: ["East mall", "West mall", "Food court", "Car park L1", "Car park L2", "Service yard"], jurisdiction: "scotland", town: "Glasgow" },
  { id: "s-rva", name: "Riverside Arena", code: "RVA", env: "events", client: "Riverside Live Ltd", address: "Riverside Quay, Glasgow G3 (fictional)", zones: ["Gate A", "Gate B", "Gate C", "Arena floor", "Front of stage", "Level 1 concourse", "Medical centre"], jurisdiction: "scotland", town: "Glasgow" },
  { id: "s-hpo", name: "Harbour Point Offices", code: "HPO", env: "corporate", client: "Harbour Point plc", address: "Harbour Point, Edinburgh EH6 (fictional)", zones: ["Reception", "Floors 1–4", "Floors 5–9", "Basement car park", "Loading bay"], jurisdiction: "scotland", town: "Edinburgh" },
  { id: "s-scg", name: "St Columba General Hospital", code: "SCG", env: "healthcare", client: "NHS Fictional Board", address: "Columba Road, Paisley (fictional)", zones: ["Emergency department", "Main entrance", "Ward 12", "Maternity", "Multi-storey"], jurisdiction: "scotland", town: "Paisley" },
  { id: "s-tcs", name: "Tollcross Night-time Zone", code: "TCS", env: "door", client: "Tollcross BID", address: "Tollcross, Edinburgh (fictional)", zones: ["The Lantern Bar", "Vault nightclub", "Taxi rank", "Main street"], jurisdiction: "scotland", town: "Edinburgh" },
  { id: "s-mpr", name: "Central Belt Patrol Route", code: "CBR", env: "mobile-patrol", client: "Multiple clients", address: "Glasgow and Lanarkshire (fictional)", zones: ["Route A", "Route B", "Keyholding store"], jurisdiction: "scotland", town: "Glasgow" },
];
export const siteForEnv = (env: EnvironmentId) => sites.find((s) => s.env === env) ?? sites[0];

export type Person = { id: string; name: string; collar: string; role: RoleId; status: ResourceStatus; siteId: string; zone: string; kind: ResourceType; callsign: string; x: number; y: number };
export type ResourceStatus = "available" | "assigned" | "en-route" | "on-scene" | "break" | "off-duty" | "needs-assistance";
export type ResourceType = "Security officer" | "Supervisor" | "Mobile patrol unit" | "Medical responder" | "Event steward" | "Facilities" | "Response team";

export const me = { id: "u-001", name: "Daniel Reid", collar: "MOG-4417", sia: "1017 4429 8813 0921", device: "Zebra TC58 · OPR-DEV-0193" };

export const staff: Person[] = [
  { id: "u-001", name: "Daniel Reid", collar: "MOG-4417", role: "security-officer", status: "on-scene", siteId: "s-qgt", zone: "East mall", kind: "Security officer", callsign: "Q1", x: 62, y: 38 },
  { id: "u-002", name: "Priya Sandhu", collar: "MOG-3082", role: "supervisor", status: "available", siteId: "s-qgt", zone: "Control", kind: "Supervisor", callsign: "Q-SUP", x: 40, y: 50 },
  { id: "u-003", name: "Callum Fraser", collar: "MOG-4520", role: "security-officer", status: "en-route", siteId: "s-qgt", zone: "West mall", kind: "Security officer", callsign: "Q2", x: 24, y: 44 },
  { id: "u-004", name: "Aisha Mensah", collar: "MOG-4611", role: "retail-crime-officer", status: "available", siteId: "s-qgt", zone: "Food court", kind: "Security officer", callsign: "Q3", x: 48, y: 70 },
  { id: "u-005", name: "Lena Kowalski", collar: "MOG-2290", role: "event-security", status: "on-scene", siteId: "s-rva", zone: "Front of stage", kind: "Security officer", callsign: "R-FOS1", x: 50, y: 30 },
  { id: "u-006", name: "Tom Achebe", collar: "MOG-5103", role: "event-steward", status: "available", siteId: "s-rva", zone: "Gate B", kind: "Event steward", callsign: "R-GB2", x: 78, y: 82 },
  { id: "u-007", name: "Morven Gillies", collar: "MMS-0144", role: "paramedic", status: "assigned", siteId: "s-rva", zone: "Medical centre", kind: "Medical responder", callsign: "MED-1", x: 18, y: 66 },
  { id: "u-008", name: "Sam O'Neill", collar: "MMS-0172", role: "medical-responder", status: "en-route", siteId: "s-rva", zone: "Level 1 concourse", kind: "Medical responder", callsign: "MED-3", x: 34, y: 54 },
  { id: "u-009", name: "Grant Lindsay", collar: "MOG-1876", role: "mobile-response", status: "en-route", siteId: "s-mpr", zone: "Route A", kind: "Mobile patrol unit", callsign: "MP-1", x: 70, y: 20 },
  { id: "u-010", name: "Fiona Baird", collar: "MOG-3344", role: "door-supervisor", status: "needs-assistance", siteId: "s-tcs", zone: "Vault nightclub", kind: "Security officer", callsign: "T-V1", x: 30, y: 30 },
  { id: "u-011", name: "Ewan Stewart", collar: "MOG-2718", role: "first-aider", status: "available", siteId: "s-rva", zone: "Gate A", kind: "Medical responder", callsign: "FA-2", x: 12, y: 84 },
  { id: "u-012", name: "Kirsty Doyle", collar: "MOG-4002", role: "security-officer", status: "break", siteId: "s-hpo", zone: "Reception", kind: "Security officer", callsign: "H1", x: 50, y: 50 },
  { id: "u-013", name: "Ross McKay", collar: "MFM-0031", role: "security-officer", status: "available", siteId: "s-qgt", zone: "Service yard", kind: "Facilities", callsign: "FM-1", x: 86, y: 60 },
  { id: "u-014", name: "Jordan Kerr", collar: "MOG-5520", role: "event-steward", status: "available", siteId: "s-rva", zone: "Gate C", kind: "Event steward", callsign: "R-GC1", x: 90, y: 40 },
];

export type IncidentCategory = "Security" | "Crime" | "Public safety" | "Medical" | "Safeguarding" | "Health and safety" | "Fire" | "Environmental" | "Operational" | "Property" | "Access control" | "Traffic and transport" | "Emergency" | "Other";
export const incidentCategories: Record<IncidentCategory, string[]> = {
  Security: ["Suspicious activity", "Trespass", "Unauthorised access", "Ejection", "Refusal of entry", "Exclusion breach", "Physical intervention"],
  Crime: ["Theft", "Attempted theft", "Assault", "Verbal abuse", "Criminal damage", "Fraud", "Drugs", "Weapon"],
  "Public safety": ["Antisocial behaviour", "Disorder", "Intoxication", "Crowd concern", "Lost child", "Missing person"],
  Medical: ["First aid", "Medical emergency", "Injury", "Illness", "Mental health"],
  Safeguarding: ["Child concern", "Adult at risk", "Domestic abuse disclosure", "Exploitation concern"],
  "Health and safety": ["Slip or trip", "Near miss", "Hazard", "Accident", "Unsafe practice"],
  Fire: ["Fire alarm activation", "Fire", "Smoke", "Fire door defect"],
  Environmental: ["Spillage", "Flooding", "Weather", "Pest"],
  Operational: ["Equipment failure", "Staffing", "Lift entrapment", "Power outage", "IT/CCTV fault"],
  Property: ["Lost property", "Found property", "Damage to property"],
  "Access control": ["Door forced", "Door held", "Tailgating", "Lost pass"],
  "Traffic and transport": ["Road traffic collision", "Parking", "Vehicle obstruction"],
  Emergency: ["Evacuation", "Lockdown", "Bomb threat", "Suspicious package"],
  Other: ["Other"],
};

export type Priority = "routine" | "urgent" | "critical";
export type LinkedRecord = { id: string; type: string; ref: string; title: string; by: string; access: "standard" | "restricted" | "medical"; requires?: Capability; state: "draft" | "submitted" | "in-review" | "approved" | "finalised" };
export type TimelineEvt = { at: string; text: string; by: string };
export type Incident = {
  id: string; ref: string; category: IncidentCategory; sub: string; title: string; priority: Priority; siteId: string; zone: string;
  status: "open" | "assigned" | "in-progress" | "awaiting-review" | "closed"; state: "draft" | "submitted" | "in-review" | "approved" | "returned" | "closed";
  reportedAt: string; reportedBy: string; summary: string; assigned: string[]; linked: LinkedRecord[]; timeline: TimelineEvt[]; discipline: "Security" | "Medical" | "Event" | "Facilities" | "Patrol";
  sync?: "synced" | "queued" | "failed"; police?: string;
};

const T = (hm: string, d = "05") => `2026-12-${d}T${hm}:00Z`;

export const incidents: Incident[] = [
  {
    id: "i-1", ref: "INC-RVA-2026-00412", category: "Crime", sub: "Assault", title: "Assault at front of stage barrier", priority: "critical", siteId: "s-rva", zone: "Front of stage",
    status: "in-progress", state: "submitted", reportedAt: T("21:42"), reportedBy: "Lena Kowalski", discipline: "Event", police: "PS-2026-118842",
    summary: "Male struck another attendee in the pit. Subject detained by security; victim treated by event medical. Police requested.",
    assigned: ["u-005", "u-007", "u-008"],
    linked: [
      { id: "l1", type: "Incident report", ref: "INC-RVA-2026-00412", title: "Security incident report", by: "L. Kowalski", access: "standard", state: "submitted" },
      { id: "l2", type: "Notebook entry", ref: "NB-2290-0311", title: "Pocket notebook 21:41–21:58", by: "L. Kowalski", access: "standard", state: "finalised" },
      { id: "l3", type: "Patient report (ePRF)", ref: "MED-RVA-0087", title: "Patient report form", by: "M. Gillies", access: "medical", requires: "medical.clinical", state: "in-review" },
      { id: "l4", type: "Witness statement", ref: "STM-RVA-0044", title: "Witness statement: K. Brodie", by: "L. Kowalski", access: "restricted", requires: "ops.supervise", state: "submitted" },
      { id: "l5", type: "Physical intervention", ref: "PI-RVA-0019", title: "Physical intervention report", by: "L. Kowalski", access: "standard", state: "in-review" },
      { id: "l6", type: "Evidence", ref: "EVD-RVA-0231", title: "BWV C-07 21:40–21:55", by: "L. Kowalski", access: "restricted", requires: "evidence", state: "submitted" },
      { id: "l7", type: "Ejection report", ref: "EJ-RVA-0102", title: "Ejection report", by: "T. Achebe", access: "standard", state: "draft" },
      { id: "l8", type: "Police liaison", ref: "PL-RVA-0012", title: "Police Scotland handover", by: "P. Sandhu", access: "restricted", requires: "ops.supervise", state: "submitted" },
    ],
    timeline: [
      { at: T("21:42"), text: "Incident raised from notebook entry NB-2290-0311", by: "L. Kowalski" },
      { at: T("21:43"), text: "MED-1 and MED-3 assigned by event control", by: "Event control" },
      { at: T("21:44"), text: "Priority set to Critical", by: "Event control" },
      { at: T("21:47"), text: "Medical on scene. Patient care recorded in Opero Medical (restricted).", by: "MED-1" },
      { at: T("21:52"), text: "Police informed. Ref PS-2026-118842", by: "P. Sandhu" },
    ],
  },
  {
    id: "i-2", ref: "INC-QGT-2026-04821", category: "Crime", sub: "Theft", title: "Theft from Unit 14 (pharmacy)", priority: "urgent", siteId: "s-qgt", zone: "East mall",
    status: "awaiting-review", state: "in-review", reportedAt: T("14:12"), reportedBy: "Daniel Reid", discipline: "Security",
    summary: "Male selected four fragrance gift sets and left without payment via east mall exit. Detained outside Unit 16. Items recovered, value £184.",
    assigned: ["u-001", "u-004"],
    linked: [
      { id: "l1", type: "Incident report", ref: "INC-QGT-2026-04821", title: "Incident report", by: "D. Reid", access: "standard", state: "in-review" },
      { id: "l2", type: "Notebook entry", ref: "NB-4417-0095", title: "Pocket notebook 14:05–14:30", by: "D. Reid", access: "standard", state: "finalised" },
      { id: "l3", type: "Evidence", ref: "EVD-QGT-0093", title: "CCTV Cam 04 east mall", by: "A. Mensah", access: "restricted", requires: "evidence", state: "submitted" },
      { id: "l4", type: "Person record", ref: "PER-0412", title: "Unidentified male UM-0412", by: "A. Mensah", access: "restricted", requires: "records.persons", state: "approved" },
    ],
    timeline: [
      { at: T("14:12"), text: "Incident created from notebook", by: "D. Reid" },
      { at: T("14:31"), text: "Submitted for supervisor review", by: "D. Reid" },
    ],
  },
  {
    id: "i-3", ref: "INC-RVA-2026-00409", category: "Medical", sub: "Illness", title: "Attendee feeling faint, Level 1 concourse", priority: "urgent", siteId: "s-rva", zone: "Level 1 concourse",
    status: "in-progress", state: "submitted", reportedAt: T("21:20"), reportedBy: "Tom Achebe", discipline: "Medical",
    summary: "Medical assistance provided. Patient details held in Opero Medical.", assigned: ["u-008"],
    linked: [{ id: "l1", type: "Patient report (ePRF)", ref: "MED-RVA-0086", title: "Patient report form", by: "S. O'Neill", access: "medical", requires: "medical.clinical", state: "draft" }],
    timeline: [{ at: T("21:20"), text: "Steward reported attendee unwell", by: "T. Achebe" }, { at: T("21:22"), text: "MED-3 assigned", by: "Event control" }],
  },
  {
    id: "i-4", ref: "INC-TCS-2026-00733", category: "Security", sub: "Physical intervention", title: "Door supervisor requires assistance, Vault", priority: "critical", siteId: "s-tcs", zone: "Vault nightclub",
    status: "open", state: "submitted", reportedAt: T("22:58"), reportedBy: "Fiona Baird", discipline: "Security", summary: "Emergency assistance activated by T-V1. Two males refusing to leave.", assigned: [],
    linked: [], timeline: [{ at: T("22:58"), text: "Emergency assistance alert received from T-V1", by: "System" }],
  },
  {
    id: "i-5", ref: "INC-HPO-2026-00128", category: "Fire", sub: "Fire alarm activation", title: "Fire alarm, floor 6 kitchen", priority: "urgent", siteId: "s-hpo", zone: "Floors 5–9",
    status: "closed", state: "approved", reportedAt: T("12:05"), reportedBy: "Kirsty Doyle", discipline: "Facilities", summary: "Toaster smoke. False alarm, reset 12:19. No evacuation required.", assigned: ["u-012"],
    linked: [], timeline: [{ at: T("12:05"), text: "Panel activation zone 6", by: "System" }, { at: T("12:19"), text: "Reset and closed", by: "K. Doyle" }],
  },
  {
    id: "i-6", ref: "INC-MPR-2026-01177", category: "Access control", sub: "Door forced", title: "Alarm activation, Unit 3 Hillend Estate", priority: "urgent", siteId: "s-mpr", zone: "Route A",
    status: "assigned", state: "submitted", reportedAt: T("22:31"), reportedBy: "ARC", discipline: "Patrol", summary: "Intruder alarm zone 4. MP-1 en route, ETA 12 min.", assigned: ["u-009"], linked: [],
    timeline: [{ at: T("22:31"), text: "Alarm receiving centre activation", by: "ARC" }, { at: T("22:33"), text: "MP-1 assigned", by: "Control" }],
  },
  {
    id: "i-7", ref: "INC-QGT-2026-04819", category: "Public safety", sub: "Antisocial behaviour", title: "Group causing nuisance, food court", priority: "routine", siteId: "s-qgt", zone: "Food court",
    status: "closed", state: "approved", reportedAt: T("12:40"), reportedBy: "Callum Fraser", discipline: "Security", summary: "Group of five asked to leave, left without issue.", assigned: ["u-003"], linked: [],
    timeline: [{ at: T("12:40"), text: "Reported", by: "C. Fraser" }],
  },
  {
    id: "i-8", ref: "INC-RVA-2026-00405", category: "Public safety", sub: "Lost child", title: "Lost child reunited, Gate B", priority: "urgent", siteId: "s-rva", zone: "Gate B",
    status: "closed", state: "approved", reportedAt: T("19:55"), reportedBy: "Tom Achebe", discipline: "Event", summary: "Child (7) separated from parent. Reunited at welfare point 20:06.", assigned: ["u-006"], linked: [],
    timeline: [{ at: T("19:55"), text: "Reported", by: "T. Achebe" }, { at: T("20:06"), text: "Reunited", by: "T. Achebe" }],
  },
];

export type NotebookEntry = { id: string; ref: string; at: string; recordedAt: string; category: string; text: string; location: string; photos: number; signature?: { data: string; at: string; by: string } | null; state: "draft" | "finalised"; incidentRef?: string; amendments: { at: string; text: string; reason: string }[]; sync: "synced" | "queued" | "local" };
export const notebook: NotebookEntry[] = [
  { id: "n1", ref: "NB-4417-0091", at: T("07:00"), recordedAt: T("07:00"), category: "Shift", text: "Booked on duty. Radio R-14 and BWV C-03 signed out. Assignment instructions read.", location: "Control room", photos: 0, state: "finalised", amendments: [], sync: "synced" },
  { id: "n2", ref: "NB-4417-0092", at: T("09:15"), recordedAt: T("09:16"), category: "Patrol", text: "Patrol of east mall and service yard. Fire exits on service corridor B clear. Shutter at Unit 22 unsecured; store manager contacted, secured 09:24.", location: "Service yard", photos: 1, state: "finalised", amendments: [], sync: "synced" },
  { id: "n3", ref: "NB-4417-0095", at: T("14:05"), recordedAt: T("14:09"), category: "Incident", text: "Observed male in Unit 14 select four fragrance gift sets and conceal in a black holdall. Male left via north exit without payment. Followed and stopped outside Unit 16.", location: "East mall, Unit 14", photos: 3, state: "finalised", incidentRef: "INC-QGT-2026-04821", amendments: [{ at: T("14:58"), text: "Correction: male left via EAST mall exit, not north.", reason: "Confirmed on review of CCTV Cam 04" }], sync: "synced" },
  { id: "n4", ref: "NB-4417-0097", at: T("15:40"), recordedAt: T("15:41"), category: "Observation", text: "Spillage outside Unit 9 reported to cleaning team. Wet floor signs placed.", location: "West mall, Unit 9", photos: 1, state: "finalised", amendments: [], sync: "queued" },
  { id: "n5", ref: "NB-4417-0098", at: T("16:20"), recordedAt: T("16:20"), category: "Briefing", text: "Received regional briefing on fragrance thefts. Group of three believed active in central area.", location: "Control room", photos: 0, state: "draft", amendments: [], sync: "local" },
];

export type RecordInfo = "verified" | "observed" | "reported" | "unverified";
export type PersonRecord = { id: string; ref: string; name: string; description: string; aliases: string[]; status: RecordInfo; source: string; review: string; access: "standard" | "restricted"; incidents: string[]; sightings: { at: string; where: string; basis: RecordInfo }[]; exclusion?: string };
export const persons: PersonRecord[] = [
  { id: "p1", ref: "PER-0412", name: "Unidentified male UM-0412", description: "White male, 30–40, approx 180cm, slim build, short dark hair, grey hooded top, black holdall.", aliases: [], status: "observed", source: "Meridian Security · Queensgate", review: "2027-03-05", access: "restricted", incidents: ["INC-QGT-2026-04821", "INC-QGT-2026-04702"], sightings: [{ at: T("14:05"), where: "Queensgate, East mall", basis: "observed" }, { at: T("11:20", "02"), where: "Queensgate, West mall", basis: "observed" }, { at: T("16:00", "28"), where: "Harbourside Retail Park", basis: "reported" }], exclusion: "EXC-2026-0188" },
  { id: "p2", ref: "PER-0388", name: "Jamie Carmichael", description: "White male, 25–30, approx 175cm, tattoo on left hand.", aliases: ["JC"], status: "verified", source: "Meridian Security · Tollcross", review: "2027-01-14", access: "restricted", incidents: ["INC-TCS-2026-00701"], sightings: [{ at: T("23:10", "29"), where: "Tollcross, Main street", basis: "observed" }], exclusion: "EXC-2026-0171" },
  { id: "p3", ref: "PER-0420", name: "Unidentified female UF-0420", description: "Female, 20–30, long red hair, green parka.", aliases: [], status: "reported", source: "Partner organisation · Harbourside Retail", review: "2026-12-19", access: "restricted", incidents: [], sightings: [{ at: T("13:30", "04"), where: "Harbourside Retail Park", basis: "reported" }] },
];
export type VehicleRecord = { id: string; ref: string; reg: string; make: string; model: string; colour: string; status: RecordInfo; incidents: string[]; sightings: { at: string; where: string; basis: RecordInfo }[]; source: string };
export const vehicles: VehicleRecord[] = [
  { id: "v1", ref: "VEH-0091", reg: "SK19 XPL", make: "Ford", model: "Focus", colour: "Silver", status: "reported", incidents: ["INC-QGT-2026-04702"], sightings: [{ at: T("13:58"), where: "Queensgate car park L2", basis: "observed" }, { at: T("16:00", "28"), where: "Harbourside Retail Park", basis: "reported" }], source: "Meridian Security · Queensgate" },
  { id: "v2", ref: "VEH-0102", reg: "SF71 KDA", make: "Vauxhall", model: "Corsa", colour: "Black", status: "observed", incidents: [], sightings: [{ at: T("22:40", "03"), where: "Hillend Estate, Unit 3", basis: "observed" }], source: "Meridian Security · Patrol" },
];

export type Intel = { id: string; ref: string; title: string; kind: "Intelligence report" | "Operational alert" | "Regional briefing" | "Site information" | "Sighting"; grade: string; status: "pending" | "approved" | "rejected"; info: RecordInfo; at: string; expires: string; distribution: string; source: string; body: string; restricted: boolean };
export const intel: Intel[] = [
  { id: "x1", ref: "INT-EAST-0931", title: "Group targeting fragrance counters", kind: "Regional briefing", grade: "B2", status: "approved", info: "observed", at: T("08:30"), expires: "2026-12-19", distribution: "All retail sites · Central region", source: "Meridian Intelligence Unit", body: "Group of three (two males, one female) entering pharmacies and department stores between 12:00 and 16:00, selecting fragrance gift sets and leaving together. Silver Ford Focus SK19 XPL seen on two occasions.", restricted: false },
  { id: "x2", ref: "ALR-RVA-0044", title: "Counterfeit wristbands in circulation", kind: "Operational alert", grade: "A1", status: "approved", info: "verified", at: T("17:10"), expires: "2026-12-06", distribution: "Riverside Arena · all staff", source: "Event control", body: "Counterfeit green wristbands detected at Gate B. Genuine bands have a holographic strip. Refer suspected counterfeits to accreditation.", restricted: false },
  { id: "x3", ref: "INT-TCS-0218", title: "Possible drug supply, Vault nightclub toilets", kind: "Intelligence report", grade: "C3", status: "pending", info: "reported", at: T("22:15"), expires: "2027-01-05", distribution: "Restricted · Tollcross supervisors", source: "Door team (anonymous patron)", body: "Patron reported two males supplying in the ground floor toilets. Not verified.", restricted: true },
  { id: "x4", ref: "SITE-HPO-0012", title: "Contractor works, basement car park", kind: "Site information", grade: "—", status: "approved", info: "verified", at: T("07:30"), expires: "2026-12-12", distribution: "Harbour Point Offices", source: "Facilities manager", body: "Lighting contractors (BrightCo) on site 08:00–16:00 daily. Passes BC-01 to BC-06.", restricted: false },
];

export type Exclusion = { id: string; ref: string; subject: string; personRef: string; scope: string[]; start: string; end: string; reason: string; status: "active" | "expired" | "pending" | "cancelled"; served: string; incidents: string[]; breaches: number };
export const exclusions: Exclusion[] = [
  { id: "e1", ref: "EXC-2026-0188", subject: "Unidentified male UM-0412", personRef: "PER-0412", scope: ["Queensgate Shopping Centre (all units)"], start: "2026-11-14", end: "2027-11-13", reason: "Repeat theft", status: "active", served: "In person by D. Reid, 14 Nov 2026 15:20, witnessed by A. Mensah", incidents: ["INC-QGT-2026-04702"], breaches: 1 },
  { id: "e2", ref: "EXC-2026-0171", subject: "Jamie Carmichael", personRef: "PER-0388", scope: ["Tollcross BID licensed premises (12 venues)"], start: "2026-10-30", end: "2027-04-29", reason: "Violence towards staff", status: "active", served: "Posted and handed in person, 30 Oct 2026", incidents: ["INC-TCS-2026-00701"], breaches: 0 },
  { id: "e3", ref: "EXC-2026-0195", subject: "Unidentified female UF-0420", personRef: "PER-0420", scope: ["Queensgate Shopping Centre"], start: "—", end: "—", reason: "Theft (alleged)", status: "pending", served: "Not served", incidents: [], breaches: 0 },
  { id: "e4", ref: "EXC-2025-0140", subject: "Ryan Thom", personRef: "PER-0301", scope: ["Harbour Point Offices"], start: "2025-09-01", end: "2026-09-01", reason: "Trespass", status: "expired", served: "In person", incidents: [], breaches: 0 },
];

export type EvidenceShare = { id: string; to: string; force: string; policeRef?: string; at: string; by: string; expires: string; download: boolean; copyRef: string; revoked?: boolean; pending?: boolean };
/** Opero Evidence: Opero's own digital evidence store (body-worn video, CCTV, photos, documents). */
export type Evidence = {
  id: string; ref: string; kind: "photo" | "cctv" | "bwv" | "document" | "receipt" | "statement" | "audio" | "external"; title: string; copy: "original" | "working";
  /** Incident the item is tagged to. Empty string = not tagged yet. */
  incident: string; size: string; hash?: string; custody: { at: string; who: string; action: string }[]; disclosure: "not-disclosed" | "requested" | "disclosed"; duration?: string; restricted?: boolean;
  recordedOn?: string; owner?: string; device?: string; categories?: string[]; retention?: string;
  status?: "Stored" | "Uploading" | "On camera" | "Awaiting upload";
  origin?: "Opero app" | "Body-worn camera" | "CCTV export" | "Public upload link" | "Upload";
  derivedFrom?: string; shares?: EvidenceShare[];
};
export const evidence: Evidence[] = [
  { id: "ev1", ref: "EVD-QGT-0093", kind: "cctv", title: "Cam 04 east mall 14:05–14:20", copy: "original", incident: "INC-QGT-2026-04821", size: "182 MB", hash: "9f2c41e8…a41e", duration: "15:00", disclosure: "requested", custody: [{ at: T("14:40"), who: "A. Mensah", action: "Exported from CCTV system (Cam 04)" }, { at: T("14:44"), who: "System", action: "Uploaded and hashed (SHA-256)" }, { at: T("15:10"), who: "P. Sandhu", action: "Viewed" }, { at: T("16:02"), who: "Police Scotland PC 2231", action: "Disclosure requested" }] , recordedOn: T("14:05"), owner: "Aisha Mensah", device: "Queensgate VMS · Cam 04", categories: ["Evidential", "Theft"], retention: "Until case closed + 6 years", status: "Stored", origin: "CCTV export", shares: [] },
  { id: "ev2", ref: "EVD-QGT-0093-W1", kind: "cctv", title: "Cam 04 clip, faces redacted", copy: "working", incident: "INC-QGT-2026-04821", size: "18 MB", duration: "01:42", disclosure: "not-disclosed", custody: [{ at: T("15:30"), who: "A. Mensah", action: "Working copy created from EVD-QGT-0093 with redaction" }] , recordedOn: T("14:05"), owner: "Aisha Mensah", categories: ["Evidential", "Theft"], retention: "Follows EVD-QGT-0093", status: "Stored", origin: "Opero app", derivedFrom: "EVD-QGT-0093", shares: [] },
  { id: "ev3", ref: "EVD-QGT-0094", kind: "photo", title: "Recovered items at Unit 16", copy: "original", incident: "INC-QGT-2026-04821", size: "3.4 MB", hash: "31bd07c2…07c2", disclosure: "not-disclosed", custody: [{ at: T("14:21"), who: "D. Reid", action: "Captured on device OPR-DEV-0193" }, { at: T("14:22"), who: "System", action: "Uploaded and hashed" }] , recordedOn: T("14:21"), owner: "Daniel Reid", device: "Opero app · OPR-DEV-0193", categories: ["Evidential", "Property"], retention: "Until case closed + 6 years", status: "Stored", origin: "Opero app", shares: [] },
  { id: "ev4", ref: "EVD-RVA-0231", kind: "bwv", title: "BWV C-07 21:40–21:55", copy: "original", incident: "INC-RVA-2026-00412", size: "640 MB", hash: "c08e5d19…5d19", duration: "15:12", disclosure: "requested", restricted: true, custody: [{ at: T("22:10"), who: "L. Kowalski", action: "Docked camera C-07" }, { at: T("22:14"), who: "System", action: "Ingested and hashed" }] , recordedOn: T("21:40"), owner: "Lena Kowalski", device: "Body-worn camera C-07", categories: ["Evidential", "Medical", "Restricted"], retention: "Until case closed + 6 years", status: "Stored", origin: "Body-worn camera", shares: [] },
  { id: "ev5", ref: "EVD-QGT-0096", kind: "receipt", title: "Till receipt value £184.00", copy: "original", incident: "INC-QGT-2026-04821", size: "220 KB", disclosure: "not-disclosed", custody: [{ at: T("14:35"), who: "D. Reid", action: "Scanned" }] , recordedOn: T("14:35"), owner: "Daniel Reid", device: "Opero app · OPR-DEV-0193", categories: ["Evidential"], retention: "Until case closed + 6 years", status: "Stored", origin: "Opero app", shares: [] },
  { id: "ev6", ref: "EVD-QGT-0101", kind: "bwv", title: "Unit 14 theft: stop outside Unit 16", copy: "original", incident: "INC-QGT-2026-04821", size: "412 MB", hash: "4be1c09a…77d0", duration: "06:41", disclosure: "not-disclosed", recordedOn: T("14:06"), owner: "Daniel Reid", device: "Body-worn camera C-12", categories: ["Evidential", "Theft"], retention: "Until case closed + 6 years", status: "Stored", origin: "Body-worn camera", shares: [], custody: [{ at: T("14:06"), who: "D. Reid", action: "Recorded on body-worn camera C-12" }, { at: T("14:31"), who: "System", action: "Uploaded over 4G from C-12 and hashed (SHA-256)" }, { at: T("14:32"), who: "D. Reid", action: "Tagged to INC-QGT-2026-04821, category Evidential, Theft" }] },
  { id: "ev7", ref: "EVD-QGT-0102", kind: "bwv", title: "Body-worn camera C-12 recording 15:40", copy: "original", incident: "", size: "196 MB", hash: "e0a5d311…19fc", duration: "03:12", disclosure: "not-disclosed", recordedOn: T("15:40"), owner: "Daniel Reid", device: "Body-worn camera C-12", categories: [], retention: "Untagged: deleted after 31 days", status: "Stored", origin: "Body-worn camera", shares: [], custody: [{ at: T("15:40"), who: "D. Reid", action: "Recorded on body-worn camera C-12" }, { at: T("15:58"), who: "System", action: "Uploaded over 4G from C-12 and hashed (SHA-256)" }] },
  { id: "ev8", ref: "EVD-QGT-0103", kind: "bwv", title: "Body-worn camera C-12 recording 16:22", copy: "original", incident: "", size: "64 MB", duration: "01:05", disclosure: "not-disclosed", recordedOn: T("16:22"), owner: "Daniel Reid", device: "Body-worn camera C-12", categories: [], retention: "Uploads when the camera is docked", status: "On camera", origin: "Body-worn camera", shares: [], custody: [{ at: T("16:22"), who: "D. Reid", action: "Recorded on body-worn camera C-12" }] },
  { id: "ev9", ref: "EVD-QGT-0104", kind: "cctv", title: "Unit 14 till camera 13:58–14:10 (store CCTV)", copy: "original", incident: "INC-QGT-2026-04821", size: "240 MB", hash: "a91f2c6e…3b08", duration: "12:00", disclosure: "not-disclosed", recordedOn: T("13:58"), owner: "Sarah Jane Lyons (Unit 14)", device: "Uploaded through a secure Opero link", categories: ["Evidential", "Theft", "Third-party CCTV"], retention: "Until case closed + 6 years", status: "Stored", origin: "Public upload link", shares: [], custody: [{ at: T("14:50"), who: "P. Sandhu", action: "Secure upload link sent to Unit 14 manager" }, { at: T("15:05"), who: "S. Lyons (Unit 14)", action: "Uploaded through secure link and hashed (SHA-256)" }, { at: T("15:06"), who: "P. Sandhu", action: "Accepted and tagged to INC-QGT-2026-04821" }] },
  { id: "ev10", ref: "EVD-QGT-0105", kind: "photo", title: "Empty display shelf, Unit 14", copy: "original", incident: "INC-QGT-2026-04821", size: "2.9 MB", hash: "6d3e8b02…c4a1", disclosure: "not-disclosed", recordedOn: T("14:24"), owner: "Daniel Reid", device: "Opero app · OPR-DEV-0193", categories: ["Evidential"], retention: "Until case closed + 6 years", status: "Stored", origin: "Opero app", shares: [], custody: [{ at: T("14:24"), who: "D. Reid", action: "Captured in the Opero app on OPR-DEV-0193" }, { at: T("14:25"), who: "System", action: "Uploaded and hashed (SHA-256)" }] },
];

export type Task = { id: string; title: string; due: string; priority: Priority; done: boolean; from: string; site: string; action?: { label: string; screen: string; params?: Record<string, string> } };
export const tasks: Task[] = [
  { id: "t1", title: "Complete fire door checks, service corridor B", due: T("17:00"), priority: "urgent", done: false, from: "P. Sandhu", site: "s-qgt", action: { label: "Start fire safety check", screen: "app", params: { appId: "fire-safety", mode: "new" } } },
  { id: "t2", title: "Witness statement from Unit 14 manager", due: T("18:00"), priority: "routine", done: false, from: "P. Sandhu", site: "s-qgt", action: { label: "Take statement from Sarah Lyons", screen: "app", params: { appId: "witness-statement", mode: "new", incident: "INC-QGT-2026-04821", party: "w-lyons", task: "t2" } } },
  { id: "t3", title: "Officer statement for Unit 14 theft", due: T("19:00"), priority: "routine", done: false, from: "System", site: "s-qgt", action: { label: "Write officer statement", screen: "app", params: { appId: "officer-statement", mode: "new", incident: "INC-QGT-2026-04821", task: "t3" } } },
  { id: "t4", title: "Read regional briefing INT-EAST-0931", due: T("12:00"), priority: "routine", done: true, from: "Intelligence Unit", site: "s-qgt" },
];

export type Briefing = { id: string; title: string; from: string; at: string; read: boolean; mandatory: boolean; body: string; ack?: boolean };
export const briefings: Briefing[] = [
  { id: "b1", title: "Fragrance theft group: central region", from: "Meridian Intelligence Unit", at: T("08:30"), read: true, mandatory: true, ack: true, body: "See INT-EAST-0931. Report all sightings through the Sightings app. Do not approach the group alone." },
  { id: "b2", title: "Christmas trading: extended hours", from: "Queensgate Centre Management", at: T("10:00"), read: false, mandatory: true, body: "From 8 December the centre closes at 21:00. Lock-up procedures updated in Site Information." },
  { id: "b3", title: "Radio channel change for car parks", from: "P. Sandhu", at: T("13:15"), read: false, mandatory: false, body: "Car park teams move to channel 3 from 14:00 due to interference." },
];

export type Patrol = { id: string; name: string; site: string; due: string; checkpoints: { id: string; name: string; done?: string; issue?: string }[] };
export const patrols: Patrol[] = [
  { id: "r1", name: "East mall and service yard", site: "s-qgt", due: T("17:30"), checkpoints: [
    { id: "c1", name: "CP-01 East entrance", done: T("16:31") }, { id: "c2", name: "CP-02 Unit 14–22 frontage", done: T("16:36") }, { id: "c3", name: "CP-03 Service corridor B" }, { id: "c4", name: "CP-04 Service yard gate" }, { id: "c5", name: "CP-05 Loading bay 2" },
  ] },
  { id: "r2", name: "Car parks L1 and L2", site: "s-qgt", due: T("18:30"), checkpoints: [{ id: "c1", name: "CP-11 L1 pay stations" }, { id: "c2", name: "CP-12 L1 stairwell" }, { id: "c3", name: "CP-13 L2 ramp" }, { id: "c4", name: "CP-14 L2 lift lobby" }] },
];

export type Occurrence = { id: string; ref?:string; at: string; text: string; by: string; type: string; siteId?:string; authorId?:string };
export const occurrences: Occurrence[] = [
  { id: "o1", at: T("07:00"), text: "Day shift on duty: Reid, Fraser, Mensah, Sandhu (sup).", by: "P. Sandhu", type: "Shift" },
  { id: "o2", at: T("08:55"), text: "Centre opened to public. All doors released.", by: "D. Reid", type: "Unlock" },
  { id: "o3", at: T("12:05"), text: "Lift 3 out of service, engineer called (Kone ref K-55120).", by: "C. Fraser", type: "Operational" },
  { id: "o4", at: T("14:12"), text: "Theft Unit 14. See INC-QGT-2026-04821.", by: "D. Reid", type: "Incident" },
  { id: "o5", at: T("15:40"), text: "Spillage West mall, cleaning attended.", by: "D. Reid", type: "Health and safety" },
];

export type Channel = { id: string; name: string; kind: "direct" | "group" | "site" | "regional" | "announcement"; restricted?: boolean; unread: number; incident?: string; participantIds?:string[]; readThrough?:string; siteId?:string };
export type MessagePriority = "normal" | "urgent" | "critical";
export type MessageKind = "message" | "broadcast" | "checkin" | "alert" | "status" | "reaction" | "edit" | "withdraw" | "pin" | "share" | "client";
export type Message = { id: string; channel: string; from: string; fromId?: string; at: string; text: string; priority?: MessagePriority; kind?: MessageKind; replyTo?: string; mentions?: string[]; mentionIds?: string[]; targetId?: string; emoji?: string; op?: "add" | "remove"; ack?: { required: boolean; by: string[]; at?: Record<string, string> }; attachment?: string; incident?: string; file?:{path:string;name:string;type:string;size:number;sha256:string} };
export const channels: Channel[] = [
  { id: "ch-ann", name: "Operational announcements", kind: "announcement", unread: 1 },
  { id: "ch-qgt", name: "Queensgate site", kind: "site", unread: 2 },
  { id: "ch-rva", name: "Riverside Arena event control", kind: "site", unread: 5 },
  { id: "ch-central", name: "Central region", kind: "regional", unread: 0 },
  { id: "ch-inc", name: "INC-RVA-2026-00412", kind: "group", unread: 3, incident: "INC-RVA-2026-00412" },
  { id: "ch-sup", name: "Supervisors", kind: "group", restricted: true, unread: 0 },
  { id: "dm-priya", name: "Priya Sandhu", kind: "direct", unread: 1 },
];
export const messages: Message[] = [
  { id: "m1", channel: "ch-ann", from: "Operations Centre", at: T("09:00"), text: "Severe weather warning for Central Belt from 18:00. Car park teams check gritting before close.", ack: { required: true, by: ["Priya Sandhu", "Callum Fraser"] } },
  { id: "m2", channel: "ch-qgt", from: "Priya Sandhu", at: T("13:15"), text: "Car park teams move to radio channel 3 from 14:00." },
  { id: "m3", channel: "ch-qgt", from: "Aisha Mensah", at: T("14:44"), text: "CCTV for Unit 14 exported and uploaded.", attachment: "EVD-QGT-0093", incident: "INC-QGT-2026-04821" },
  { id: "m4", channel: "ch-qgt", from: "Callum Fraser", at: T("15:02"), text: "Lift 3 back in service." },
  { id: "m5", channel: "dm-priya", from: "Priya Sandhu", at: T("15:20"), text: "Daniel, good work on Unit 14. Can you get the manager's statement before 18:00?" },
  { id: "m6", channel: "ch-inc", from: "Event control", at: T("21:44"), text: "MED-1 and MED-3 to front of stage, barrier left of centre." },
  { id: "m7", channel: "ch-inc", from: "Lena Kowalski", at: T("21:49"), text: "Subject detained at pit exit 2, awaiting police." },
  { id: "m8", channel: "ch-inc", from: "Priya Sandhu", at: T("21:52"), text: "Police informed, ref PS-2026-118842. ETA 10 minutes." },
  { id: "m9", channel: "ch-rva", from: "Event control", at: T("21:30"), text: "Capacity 86%. Gate B ingress paused for 5 minutes.", ack: { required: true, by: ["Tom Achebe"] } },
];

export type MedicalIncident = {
  id: string; ref: string; incidentRef?: string; siteId: string; location: string; priority?: "P1" | "P2" | "P3"; status: "awaiting" | "assigned" | "on-scene" | "transporting" | "documentation" | "complete";
  reportedAt: string; responders: string[]; complaint: string; ambulance?: { requested: string; ref?: string; arrived?: string; departed?: string; destination?: string }; patientInitials: string; documentation: "not-started" | "in-progress" | "awaiting-review" | "finalised";
};
export const medical: MedicalIncident[] = [
  { id: "md1", ref: "MED-RVA-0087", incidentRef: "INC-RVA-2026-00412", siteId: "s-rva", location: "Front of stage, barrier left", priority: "P2", status: "on-scene", reportedAt: T("21:43"), responders: ["Morven Gillies", "Sam O'Neill"], complaint: "Facial injury following assault", ambulance: { requested: T("21:55"), ref: "SAS-20261205-7781" }, patientInitials: "K.B.", documentation: "in-progress" },
  { id: "md2", ref: "MED-RVA-0086", incidentRef: "INC-RVA-2026-00409", siteId: "s-rva", location: "Level 1 concourse, bar 3", priority: "P3", status: "documentation", reportedAt: T("21:20"), responders: ["Sam O'Neill"], complaint: "Feeling faint", patientInitials: "R.M.", documentation: "in-progress" },
  { id: "md3", ref: "MED-RVA-0088", siteId: "s-rva", location: "Gate A queue", status: "awaiting", reportedAt: T("22:02"), responders: [], complaint: "Ankle injury, unable to weight-bear", patientInitials: "—", documentation: "not-started" },
  { id: "md4", ref: "MED-RVA-0084", siteId: "s-rva", location: "Medical centre", priority: "P3", status: "complete", reportedAt: T("20:10"), responders: ["Ewan Stewart"], complaint: "Minor cut to hand", patientInitials: "J.T.", documentation: "finalised" },
  { id: "md5", ref: "MED-RVA-0085", siteId: "s-rva", location: "Arena floor", priority: "P2", status: "complete", reportedAt: T("20:48"), responders: ["Morven Gillies"], complaint: "Intoxication, reduced responsiveness", ambulance: { requested: T("20:55"), ref: "SAS-20261205-7712", arrived: T("21:09"), departed: T("21:24"), destination: "Queen Elizabeth University Hospital" }, patientInitials: "A.D.", documentation: "awaiting-review" },
];

export type Notification = { id: string; at: string; title: string; body: string; tone: "info" | "warning" | "critical" | "success"; read: boolean };
export const notifications: Notification[] = [
  { id: "nt1", at: T("16:02"), title: "Evidence disclosure requested", body: "Police Scotland requested EVD-QGT-0093.", tone: "info", read: false },
  { id: "nt2", at: T("15:20"), title: "Task assigned", body: "Witness statement from Unit 14 manager, due 18:00.", tone: "info", read: false },
  { id: "nt3", at: T("14:58"), title: "Incident returned for detail", body: "INC-QGT-2026-04701: add property value.", tone: "warning", read: false },
  { id: "nt4", at: T("10:00"), title: "New mandatory briefing", body: "Christmas trading: extended hours.", tone: "info", read: true },
];

export type Audit = { at: string; who: string; action: string; record: string; reason?: string };
export const audit: Audit[] = [
  { at: T("22:01"), who: "Morven Gillies", action: "Viewed", record: "MED-RVA-0087" },
  { at: T("21:58"), who: "Priya Sandhu", action: "Access justified: viewed restricted statement", record: "STM-RVA-0044", reason: "Supervisor review of assault incident" },
  { at: T("16:02"), who: "Police Scotland PC 2231", action: "Disclosure requested", record: "EVD-QGT-0093" },
  { at: T("15:10"), who: "Priya Sandhu", action: "Viewed", record: "EVD-QGT-0093" },
  { at: T("14:58"), who: "Daniel Reid", action: "Amendment recorded", record: "NB-4417-0095", reason: "Exit corrected after CCTV review" },
  { at: T("14:12"), who: "Daniel Reid", action: "Created", record: "INC-QGT-2026-04821" },
  { at: T("09:02"), who: "Sarah Whitlock", action: "Role changed: Supervisor", record: "User Priya Sandhu" },
];

export const documents = [
  { id: "d1", title: "Assignment instructions: Queensgate", kind: "Assignment instructions", updated: "2026-11-20", size: "1.2 MB", site: "s-qgt" },
  { id: "d2", title: "Emergency procedures: evacuation and invacuation", kind: "Emergency procedure", updated: "2026-10-02", size: "860 KB", site: "all" },
  { id: "d3", title: "Bomb threat checklist", kind: "Emergency procedure", updated: "2026-09-14", size: "120 KB", site: "all" },
  { id: "d4", title: "Event management plan: Riverside Arena Winter Series", kind: "Event plan", updated: "2026-12-01", size: "4.8 MB", site: "s-rva" },
  { id: "d5", title: "Lock-up procedure (Christmas hours)", kind: "Procedure", updated: "2026-12-04", size: "240 KB", site: "s-qgt" },
  { id: "d6", title: "Use of force policy", kind: "Policy", updated: "2026-06-30", size: "310 KB", site: "all" },
];
