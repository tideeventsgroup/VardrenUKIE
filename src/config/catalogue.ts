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
  a("comms", "Communications", "core", MessagesSquare, "ops.core", "comms", { short: "Comms" }),
  // Intelligence and investigations
  a("intel", "Intelligence Reports", "intel", Radar, "intel.read", "intel", { short: "Intelligence" }),
];

export const appById = (id: string) => catalogue.find((x) => x.id === id);
