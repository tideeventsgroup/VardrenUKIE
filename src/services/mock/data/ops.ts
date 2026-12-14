import type { JurisdictionId } from "@/config/jurisdictions";
/* Shared types and empty working lists. Every list is filled from the signed-in company's own records. */
import type { EnvironmentId } from "@/config/environments";
import type { RoleId, Capability } from "@/config/roles";

export const ORG = { id: "", name: "", tenants: [] as string[] };

export type SiteRec = { id: string; name: string; code: string; env: EnvironmentId; client: string; address: string; zones: string[]; jurisdiction: JurisdictionId; town: string };
export const sites: SiteRec[] = [];
/** Used only before a company's sites have loaded, so screens never read a missing site. */
export const emptySite: SiteRec = { id: "", name: "", code: "", env: "retail", client: "", address: "", zones: ["General"], jurisdiction: "scotland", town: "" };
export const siteForEnv = (env: EnvironmentId): SiteRec => sites.find((s) => s.env === env) ?? sites[0] ?? emptySite;

export type Person = { id: string; name: string; collar: string; role: RoleId; status: ResourceStatus; siteId: string; zone: string; kind: ResourceType; callsign: string; x: number; y: number };
export type ResourceStatus = "available" | "assigned" | "en-route" | "on-scene" | "break" | "off-duty" | "needs-assistance";
export type ResourceType = "Security officer" | "Supervisor" | "Mobile patrol unit" | "Medical responder" | "Event steward" | "Facilities" | "Response team";

export const me = { id: "", name: "", collar: "", sia: "", device: "" };

export const staff: Person[] = [];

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

export const incidents: Incident[] = [];

export type NotebookEntry = { id: string; ref: string; at: string; recordedAt: string; category: string; text: string; location: string; photos: number; signature?: { data: string; at: string; by: string } | null; state: "draft" | "finalised"; incidentRef?: string; amendments: { at: string; text: string; reason: string }[]; sync: "synced" | "queued" | "local" };
export const notebook: NotebookEntry[] = [];

export type RecordInfo = "verified" | "observed" | "reported" | "unverified";
export type PersonRecord = { id: string; ref: string; name: string; description: string; aliases: string[]; status: RecordInfo; source: string; review: string; access: "standard" | "restricted"; incidents: string[]; sightings: { at: string; where: string; basis: RecordInfo }[]; exclusion?: string };
export const persons: PersonRecord[] = [];
export type VehicleRecord = { id: string; ref: string; reg: string; make: string; model: string; colour: string; status: RecordInfo; incidents: string[]; sightings: { at: string; where: string; basis: RecordInfo }[]; source: string };
export const vehicles: VehicleRecord[] = [];

export type Intel = { id: string; ref: string; title: string; kind: "Intelligence report" | "Operational alert" | "Regional briefing" | "Site information" | "Sighting"; grade: string; status: "pending" | "approved" | "rejected"; info: RecordInfo; at: string; expires: string; distribution: string; source: string; body: string; restricted: boolean };
export const intel: Intel[] = [];

export type Exclusion = { id: string; ref: string; subject: string; personRef: string; scope: string[]; start: string; end: string; reason: string; status: "active" | "expired" | "pending" | "cancelled"; served: string; incidents: string[]; breaches: number };
export const exclusions: Exclusion[] = [];

export type EvidenceShare = { id: string; to: string; force: string; policeRef?: string; at: string; by: string; expires: string; download: boolean; copyRef: string; revoked?: boolean; pending?: boolean };
/** Vardren Evidence: Vardren's own digital evidence store (body-worn video, CCTV, photos, documents). */
export type Evidence = {
  id: string; ref: string; kind: "photo" | "cctv" | "bwv" | "document" | "receipt" | "statement" | "audio" | "external"; title: string; copy: "original" | "working";
  /** Incident the item is tagged to. Empty string = not tagged yet. */
  incident: string; size: string; hash?: string; custody: { at: string; who: string; action: string }[]; disclosure: "not-disclosed" | "requested" | "disclosed"; duration?: string; restricted?: boolean;
  recordedOn?: string; owner?: string; device?: string; categories?: string[]; retention?: string;
  status?: "Stored" | "Uploading" | "On camera" | "Awaiting upload";
  origin?: "Vardren app" | "Body-worn camera" | "CCTV export" | "Public upload link" | "Upload";
  derivedFrom?: string; shares?: EvidenceShare[];
};
export const evidence: Evidence[] = [];

export type Task = { id: string; title: string; due: string; priority: Priority; done: boolean; from: string; site: string; action?: { label: string; screen: string; params?: Record<string, string> } };
export const tasks: Task[] = [];

export type Briefing = { id: string; title: string; from: string; at: string; read: boolean; mandatory: boolean; body: string; ack?: boolean };
export const briefings: Briefing[] = [];

export type Patrol = { id: string; name: string; site: string; due: string; checkpoints: { id: string; name: string; done?: string; issue?: string }[] };
export const patrols: Patrol[] = [];

export type Occurrence = { id: string; ref?:string; at: string; text: string; by: string; type: string; siteId?:string; authorId?:string };
export const occurrences: Occurrence[] = [];

export type Channel = { id: string; name: string; kind: "direct" | "group" | "site" | "regional" | "announcement"; restricted?: boolean; unread: number; incident?: string; participantIds?:string[]; readThrough?:string; siteId?:string };
export type MessagePriority = "normal" | "urgent" | "critical";
export type MessageKind = "message" | "broadcast" | "checkin" | "alert" | "status" | "reaction" | "edit" | "withdraw" | "pin" | "share" | "client";
export type Message = { id: string; channel: string; from: string; fromId?: string; at: string; text: string; priority?: MessagePriority; kind?: MessageKind; replyTo?: string; mentions?: string[]; mentionIds?: string[]; targetId?: string; emoji?: string; op?: "add" | "remove"; ack?: { required: boolean; by: string[]; at?: Record<string, string> }; attachment?: string; incident?: string; file?:{path:string;name:string;type:string;size:number;sha256:string} };
export const channels: Channel[] = [];
export const messages: Message[] = [];

export type MedicalIncident = {
  id: string; ref: string; incidentRef?: string; siteId: string; location: string; priority?: "P1" | "P2" | "P3"; status: "awaiting" | "assigned" | "on-scene" | "transporting" | "documentation" | "complete";
  reportedAt: string; responders: string[]; complaint: string; ambulance?: { requested: string; ref?: string; arrived?: string; departed?: string; destination?: string }; patientInitials: string; documentation: "not-started" | "in-progress" | "awaiting-review" | "finalised";
};
export const medical: MedicalIncident[] = [];

export type Notification = { id: string; at: string; title: string; body: string; tone: "info" | "warning" | "critical" | "success"; read: boolean };
export const notifications: Notification[] = [];

export type Audit = { at: string; who: string; action: string; record: string; reason?: string };
export const audit: Audit[] = [];

export const documents: { id: string; title: string; kind: string; updated: string; size: string; site: string }[] = [];
