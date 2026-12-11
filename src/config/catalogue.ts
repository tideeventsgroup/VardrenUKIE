import type { LucideIcon } from "lucide-react";
import {
  BookUser, ClipboardPen, Target,
  NotebookPen, BookOpenText, AlertTriangle, Search, ListChecks, Megaphone, ArrowRightLeft, Route, Building2, FileText, ClipboardList,
  HeartPulse, MessagesSquare, Radar, UsersRound, Car, Eye, FolderSearch, Briefcase, FolderLock, FileSignature, PenLine, Ban, Siren,
  PackageSearch, Stethoscope, ClipboardPlus, Bandage, Activity, HandHeart, FileX2, ShieldAlert, UserSearch, HeartHandshake, Brain,
  Ambulance, Bone, DoorOpen, IdCard, KeyRound, BellRing, Truck, Hand, LogOut, UserX, ScanSearch, Lock, Wrench, CarFront, HardHat,
  TriangleAlert, OctagonAlert, ClipboardCheck, Flame, Footprints, ClipboardType, CheckCheck, FileWarning, BadgeCheck, CalendarRange,
  Users, ScrollText, Cross, Ticket, Map, Gauge, FileBarChart, Megaphone as MegaphoneIcon, MessageSquareQuote, PhoneCall,
} from "lucide-react";
import type { Capability } from "./roles";

export type AppGroup = "core" | "intel" | "medical" | "security" | "safety" | "events";
export const groupNames: Record<AppGroup, string> = {
  core: "Core operations",
  intel: "Intelligence and investigations",
  medical: "Medical and safeguarding",
  security: "Security operations",
  safety: "Safety and compliance",
  events: "Event operations",
};

/** screen: a built-in screen key, or "form:<templateId>" for the universal smart-form screen. */
export type AppDef = { id: string; name: string; short?: string; group: AppGroup; Icon: LucideIcon; requires: Capability; screen: string; confidential?: boolean };

const a = (id: string, name: string, group: AppGroup, Icon: LucideIcon, requires: Capability, screen?: string, extra: Partial<AppDef> = {}): AppDef =>
  ({ id, name, group, Icon, requires, screen: screen ?? `form:${id}`, ...extra });

export const catalogue: AppDef[] = [
  // Core operations
  a("notebook", "Pocket Notebook", "core", NotebookPen, "ops.core", "notebook", { short: "Notebook" }),
  a("occurrence-book", "Daily Occurrence Book", "core", BookOpenText, "ops.core", "occurrence", { short: "Occurrences" }),
  a("incidents", "Incident Management", "core", AlertTriangle, "ops.core", "incidents", { short: "Incidents" }),
  a("search", "Operational Search", "core", Search, "ops.core", "search", { short: "Search" }),
  a("tasks", "Tasks", "core", ListChecks, "ops.core", "tasks"),
  a("briefings", "Briefings", "core", Megaphone, "ops.core", "briefings"),
  a("handover", "Shift Handover", "core", ArrowRightLeft, "ops.core", "handover", { short: "Handover" }),
  a("patrols", "Patrol Management", "core", Route, "ops.core", "patrols", { short: "Patrols" }),
  a("site-info", "Site Information", "core", Building2, "ops.core", "site-info", { short: "Site info" }),
  a("documents", "Operational Documents", "core", FileText, "ops.core", "documents", { short: "Documents" }),
  a("smart-forms", "Smart Forms", "core", ClipboardList, "ops.core", "forms", { short: "Forms" }),
  a("officer-safety", "Officer Safety", "core", HeartPulse, "ops.core", "safety", { short: "Safety" }),
  a("comms", "Communications", "core", MessagesSquare, "ops.core", "comms", { short: "Comms" }),
  // Intelligence and investigations
  a("intel", "Intelligence Reports", "intel", Radar, "intel.read", "intel", { short: "Intelligence" }),
  a("records", "Opero Records", "intel", BookUser, "ops.core", "records", { short: "Records" }),
  a("reviews", "Review Queue", "intel", ClipboardPen, "ops.supervise", "reviews", { short: "Reviews" }),
  a("problems", "Problem Solving", "intel", Target, "intel.read", "problems", { short: "Problems" }),
  a("persons", "Person Records", "intel", UsersRound, "records.persons", "persons", { short: "Persons" }),
  a("vehicles", "Vehicle Records", "intel", Car, "records.persons", "vehicles", { short: "Vehicles" }),
  a("sightings", "Sightings", "intel", Eye, "intel.read"),
  a("investigations", "Investigations", "intel", FolderSearch, "intel.write"),
  a("cases", "Case Management", "intel", Briefcase, "intel.write", "cases", { short: "Cases" }),
  a("evidence", "Digital Evidence", "intel", FolderLock, "evidence", "evidence", { short: "Evidence" }),
  a("witness-statement", "Witness Statements", "intel", FileSignature, "ops.core", undefined, { short: "Witness stmt" }),
  a("officer-statement", "Officer Statements", "intel", PenLine, "ops.core", undefined, { short: "Officer stmt" }),
  a("exclusions", "Exclusion Management", "intel", Ban, "security.ops", "exclusions", { short: "Exclusions" }),
  a("police-liaison", "Police Liaison", "intel", Siren, "ops.core"),
  a("lost-found", "Property (lost, recovered, seized)", "intel", PackageSearch, "ops.core", "property", { short: "Property" }),
  // Medical and safeguarding
  a("medical", "Medical Incidents", "medical", Stethoscope, "medical.firstaid", "medical", { short: "Medical", confidential: true }),
  a("eprf", "Patient Report Forms", "medical", ClipboardPlus, "medical.clinical", "eprf-list", { short: "ePRF", confidential: true }),
  a("first-aid", "First Aid Treatment", "medical", Bandage, "medical.firstaid", undefined, { short: "First aid", confidential: true }),
  a("observations", "Patient Observations", "medical", Activity, "medical.clinical", "eprf-list", { short: "Observations", confidential: true }),
  a("medical-handover", "Medical Handover", "medical", HandHeart, "medical.clinical", undefined, { short: "Med handover", confidential: true }),
  a("patient-refusal", "Patient Refusal Records", "medical", FileX2, "medical.firstaid", undefined, { short: "Refusals", confidential: true }),
  a("safeguarding", "Safeguarding Reports", "medical", ShieldAlert, "ops.core", undefined, { short: "Safeguarding", confidential: true }),
  a("missing-person", "Missing Persons", "medical", UserSearch, "ops.core", undefined, { short: "Missing person" }),
  a("welfare-check", "Welfare Checks", "medical", HeartHandshake, "ops.core", undefined, { short: "Welfare" }),
  a("mental-health", "Mental Health Concerns", "medical", Brain, "ops.core", undefined, { short: "Mental health", confidential: true }),
  a("accident", "Accident Reporting", "medical", Ambulance, "ops.core", undefined, { short: "Accident" }),
  a("injury", "Injury Reporting", "medical", Bone, "ops.core", undefined, { short: "Injury" }),
  // Security operations
  a("access-control", "Access Control", "security", DoorOpen, "security.ops", undefined, { short: "Access" }),
  a("visitors", "Visitor Management", "security", IdCard, "security.ops", undefined, { short: "Visitors" }),
  a("keys", "Key Management", "security", KeyRound, "security.ops", undefined, { short: "Keys" }),
  a("alarm-response", "Alarm Response", "security", BellRing, "security.ops", undefined, { short: "Alarms" }),
  a("mobile-response", "Mobile Response", "security", Truck, "security.ops", undefined, { short: "Response" }),
  a("physical-intervention", "Physical Intervention", "security", Hand, "security.ops", undefined, { short: "Intervention" }),
  a("ejection", "Ejection Reports", "security", LogOut, "security.ops", undefined, { short: "Ejections" }),
  a("refusal-entry", "Refusal of Entry", "security", UserX, "security.ops", undefined, { short: "Refusals" }),
  a("search-record", "Search Records", "security", ScanSearch, "security.ops", undefined, { short: "Searches" }),
  a("lock-unlock", "Lock and Unlock", "security", Lock, "security.ops", undefined, { short: "Lock/unlock" }),
  a("equipment", "Equipment Management", "security", Wrench, "security.ops", undefined, { short: "Equipment" }),
  a("vehicle-inspection", "Vehicle Inspections", "security", CarFront, "security.ops", undefined, { short: "Vehicle check" }),
  // Safety and compliance
  a("health-safety", "Health and Safety", "safety", HardHat, "safety", undefined, { short: "H&S" }),
  a("near-miss", "Near Miss Reporting", "safety", TriangleAlert, "safety", undefined, { short: "Near miss" }),
  a("hazard", "Hazard Reporting", "safety", OctagonAlert, "safety", undefined, { short: "Hazards" }),
  a("risk-assessment", "Risk Assessments", "safety", ClipboardCheck, "safety", undefined, { short: "Risk assess." }),
  a("fire-safety", "Fire Safety", "safety", Flame, "safety", undefined, { short: "Fire safety" }),
  a("evacuation", "Evacuation Management", "safety", Footprints, "safety", undefined, { short: "Evacuation" }),
  a("site-inspection", "Site Inspections", "safety", ClipboardType, "safety", undefined, { short: "Site insp." }),
  a("equipment-inspection", "Equipment Inspections", "safety", CheckCheck, "safety", undefined, { short: "Equip. insp." }),
  a("emergency-procedures", "Emergency Procedures", "safety", FileWarning, "safety", "documents", { short: "Emergency" }),
  a("riddor", "RIDDOR Review", "safety", ScrollText, "ops.supervise", undefined, { short: "RIDDOR" }),
  a("compliance", "Compliance Checks", "safety", BadgeCheck, "safety", undefined, { short: "Compliance" }),
  // Event operations
  a("event-incidents", "Event Incident Management", "events", CalendarRange, "events", "incidents", { short: "Event incidents" }),
  a("crowd", "Crowd Monitoring", "events", Users, "events", "crowd", { short: "Crowd" }),
  a("event-log", "Event Control Log", "events", ScrollText, "events", "occurrence", { short: "Control log" }),
  a("medical-coordination", "Medical Coordination", "events", Cross, "medical.firstaid", "medical", { short: "Med coord." }),
  a("accreditation", "Accreditation", "events", Ticket, "events", undefined),
  a("event-briefings", "Event Briefings", "events", MegaphoneIcon, "events", "briefings", { short: "Event brief" }),
  a("zones", "Operational Zones", "events", Map, "events", "crowd", { short: "Zones" }),
  a("capacity", "Capacity Monitoring", "events", Gauge, "events", "crowd", { short: "Capacity" }),
  a("event-safety-report", "Event Safety Reports", "events", FileBarChart, "events", undefined, { short: "Safety report" }),
  a("emergency-escalation", "Emergency Escalation", "events", PhoneCall, "events", undefined, { short: "Escalation" }),
  a("event-debrief", "Event Debriefing", "events", MessageSquareQuote, "events", undefined, { short: "Debrief" }),
];

export const appById = (id: string) => catalogue.find((x) => x.id === id);
