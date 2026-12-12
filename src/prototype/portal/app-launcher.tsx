"use client";
import * as React from "react";
import {
  Activity, AlertTriangle, BarChart3, BookMarked, BookOpenText, Building2, ClipboardList, Eye, FileSearch, FileText, FolderLock, Gavel, HeartPulse, Home, LayoutTemplate,
  type LucideIcon, MessagesSquare, Megaphone, NotebookPen, Radio, Route, Settings2, ShieldAlert, Star, Stethoscope, Smartphone,
} from "lucide-react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SearchField } from "@/components/ui/search-field";
import type { PortalSection } from "@/components/shell/top-nav";
import { requestRegisterTab } from "../registers/registers-app";
import { useOpero } from "../store";

type Entry = { id: string; name: string; description: string; icon: LucideIcon; section?: PortalSection; tab?: string; mobile?: string; needs?: (can: (capability: string) => boolean) => boolean };
const staff = (can: (capability: string) => boolean) => can("ops.supervise") || can("command");

export const launcherEntries: Entry[] = [
  { id: "home", name: "Home", description: "Overview of your operation", icon: Home, section: "Overview" },
  { id: "incidents", name: "Incidents", description: "Report, review and close incidents", icon: AlertTriangle, section: "Incidents" },
  { id: "occurrence", name: "Occurrence Book", description: "Chronological site log", icon: BookOpenText, section: "Daily occurrence" },
  { id: "notebook", name: "Notebook", description: "Personal notebook entries", icon: NotebookPen, mobile: "notebook" },
  { id: "intelligence", name: "Intelligence", description: "Graded reports and alerts", icon: Eye, section: "Intelligence" },
  { id: "chat", name: "Chat", description: "Messages, channels and broadcasts", icon: MessagesSquare, section: "Communications" },
  { id: "control", name: "Control", description: "Dispatch queue and officer status", icon: Radio, section: "Control", tab: "board" },
  { id: "medical", name: "Medical", description: "Restricted first aid and patient reports", icon: Stethoscope, section: "Records", tab: "medical", needs: (can) => can("medical.firstaid") || can("medical.clinical") },
  { id: "evidence", name: "Evidence", description: "Evidence log with SHA-256 hashes", icon: FileSearch, section: "Records", tab: "evidence", needs: (can) => can("evidence") },
  { id: "statements", name: "Statements", description: "Witness and officer statements", icon: FileText, section: "Records", tab: "statement" },
  { id: "cases", name: "Cases", description: "Investigations and linked records", icon: FolderLock, section: "Records", tab: "case", needs: staff },
  { id: "patrols", name: "Patrols", description: "Patrol records and compliance", icon: Route, section: "Control", tab: "patrol" },
  { id: "welfare", name: "Welfare", description: "Scheduled and overdue welfare checks", icon: HeartPulse, section: "Control", tab: "welfare" },
  { id: "briefings", name: "Briefings", description: "Publish and track acknowledgement", icon: Megaphone, section: "Control", tab: "briefing" },
  { id: "forms", name: "Forms", description: "Smart forms and submissions", icon: LayoutTemplate, section: "Records", tab: "forms" },
  { id: "exclusions", name: "Exclusions", description: "Notices, approval and expiry", icon: Gavel, section: "Records", tab: "exclusion", needs: (can) => staff(can) || can("security.ops") || can("records.persons") },
  { id: "clients", name: "Clients", description: "Client requests and approved updates", icon: Building2, section: "Records", tab: "request" },
  { id: "insights", name: "Insights", description: "Trends and search across records", icon: BarChart3, section: "Insights", needs: staff },
  { id: "codes", name: "Codes", description: "Reference formats and code libraries", icon: BookMarked, section: "Codes" },
  { id: "devices", name: "Devices", description: "Trusted devices and revocation", icon: Smartphone, section: "Administration", tab: "devices" },
  { id: "admin", name: "Administration", description: "Organisation settings and audit", icon: Settings2, section: "Administration", needs: (can) => can("admin") },
];

const PINS = "opero.portal-pins", RECENT = "opero.portal-recent";
const read = (key: string): string[] => { try { const parsed = JSON.parse(window.localStorage.getItem(key) ?? "[]"); return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : []; } catch { return []; } };
const write = (key: string, value: string[]) => { try { window.localStorage.setItem(key, JSON.stringify(value.slice(0, 12))); } catch { /* preferences only */ } };

export function AppLauncher({ visible, onClose }: { visible: readonly PortalSection[]; onClose: () => void }) {
  const s = useOpero();
  const [query, setQuery] = React.useState("");
  const [pins, setPins] = React.useState<string[]>([]);
  const [recent, setRecent] = React.useState<string[]>([]);
  React.useEffect(() => { setPins(read(PINS)); setRecent(read(RECENT)); }, []);
  const can = s.can as (capability: string) => boolean;
  const allowed = launcherEntries.filter((entry) => (!entry.section || visible.includes(entry.section)) && (!entry.needs || entry.needs(can)));
  const needle = query.trim().toLowerCase();
  const shown = allowed.filter((entry) => !needle || `${entry.name} ${entry.description}`.toLowerCase().includes(needle));
  const open = (entry: Entry) => {
    write(RECENT, [entry.id, ...recent.filter((id) => id !== entry.id)]);
    if (entry.mobile) { s.setSurface("mobile"); s.nav.reset(entry.mobile as never); }
    else if (entry.section) { if (entry.tab && (entry.section === "Control" || entry.section === "Records")) requestRegisterTab(entry.tab); s.setPortalSection(entry.section); }
    onClose();
  };
  const togglePin = (id: string) => { const next = pins.includes(id) ? pins.filter((item) => item !== id) : [id, ...pins]; setPins(next); write(PINS, next); };
  const tile = (entry: Entry) => (
    <li key={entry.id} className="relative">
      <button type="button" onClick={() => open(entry)} className="flex w-full items-start gap-3 rounded-lg border border-border bg-surface p-3 pr-10 text-left hover:border-primary">
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-subtle text-primary"><entry.icon className="size-5" /></span>
        <span className="min-w-0"><span className="block text-sm font-semibold">{entry.name}</span><span className="block text-xs text-fg-muted">{entry.description}</span></span>
      </button>
      <button type="button" onClick={() => togglePin(entry.id)} aria-pressed={pins.includes(entry.id)} aria-label={pins.includes(entry.id) ? `Unpin ${entry.name}` : `Pin ${entry.name}`} className="absolute right-2 top-2 grid size-7 place-items-center rounded-md text-fg-muted hover:bg-surface-hover">
        <Star className={cn("size-4", pins.includes(entry.id) && "fill-warning text-warning")} />
      </button>
    </li>
  );
  const pinned = pins.map((id) => allowed.find((entry) => entry.id === id)).filter((entry): entry is Entry => Boolean(entry));
  const recents = recent.map((id) => allowed.find((entry) => entry.id === id)).filter((entry): entry is Entry => Boolean(entry) && !pins.includes(entry!.id)).slice(0, 4);
  return (
    <Dialog open onOpenChange={(value) => { if (!value) onClose(); }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader><DialogTitle>Apps</DialogTitle><DialogDescription>Everything your role and subscription allow. Star an app to pin it.</DialogDescription></DialogHeader>
        <SearchField value={query} onValueChange={setQuery} placeholder="Search apps" aria-label="Search apps" autoFocus />
        {!needle && pinned.length > 0 && <section><h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">Pinned</h3><ul className="grid gap-2 sm:grid-cols-2">{pinned.map(tile)}</ul></section>}
        {!needle && recents.length > 0 && <section><h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">Recent</h3><ul className="grid gap-2 sm:grid-cols-2">{recents.map(tile)}</ul></section>}
        <section><h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">All apps</h3>
          {shown.length === 0 ? <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-fg-muted">No app matches.</p> : <ul className="grid gap-2 sm:grid-cols-2">{shown.map(tile)}</ul>}
        </section>
      </DialogContent>
    </Dialog>
  );
}

const SIDEBAR = "opero.portal-sidebar";

/** 232px contextual sidebar: apps in the current section, then pinned and recent apps. Collapsible; the choice is remembered per browser. */
export function ContextSidebar({ visible }: { visible: readonly PortalSection[] }) {
  const s = useOpero();
  const [collapsed, setCollapsed] = React.useState(false);
  const [pins, setPins] = React.useState<string[]>([]);
  const [recent, setRecent] = React.useState<string[]>([]);
  React.useEffect(() => { try { setCollapsed(window.localStorage.getItem(SIDEBAR) === "1"); } catch { /* default open */ } setPins(read(PINS)); setRecent(read(RECENT)); }, [s.portalSection]);
  const can = s.can as (capability: string) => boolean;
  const allowed = launcherEntries.filter((entry) => (!entry.section || visible.includes(entry.section)) && (!entry.needs || entry.needs(can)));
  const here = allowed.filter((entry) => entry.section === s.portalSection);
  const pick = (ids: string[]) => ids.map((id) => allowed.find((entry) => entry.id === id)).filter((entry): entry is Entry => Boolean(entry));
  const go = (entry: Entry) => {
    write(RECENT, [entry.id, ...recent.filter((id) => id !== entry.id)]);
    if (entry.mobile) { s.setSurface("mobile"); s.nav.reset(entry.mobile as never); return; }
    if (entry.section) { if (entry.tab && (entry.section === "Control" || entry.section === "Records")) requestRegisterTab(entry.tab); s.setPortalSection(entry.section); }
  };
  const toggle = () => { const next = !collapsed; setCollapsed(next); try { window.localStorage.setItem(SIDEBAR, next ? "1" : "0"); } catch { /* preference only */ } };
  if (here.length < 2 && pins.length === 0 && recent.length === 0) return null;
  const group = (title: string, entries: Entry[]) => entries.length === 0 ? null : (
    <div className="grid gap-0.5"><h3 className="px-2 pb-1 pt-3 text-2xs font-semibold uppercase tracking-wide text-fg-muted">{title}</h3>
      {entries.map((entry) => <button key={`${title}-${entry.id}`} type="button" onClick={() => go(entry)} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-fg-secondary hover:bg-surface-hover hover:text-fg"><entry.icon className="size-4 shrink-0" />{entry.name}</button>)}
    </div>);
  return (
    <aside aria-label="Contextual navigation" className={cn("hidden shrink-0 border-r border-border bg-surface lg:block", collapsed ? "w-10" : "w-[232px]")}>
      <div className="flex h-full flex-col overflow-y-auto p-1.5">
        <button type="button" onClick={toggle} aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="ml-auto grid size-8 place-items-center rounded-md text-fg-muted hover:bg-surface-hover">{collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}</button>
        {!collapsed && <>{group(String(s.portalSection), here)}{group("Pinned", pick(pins))}{group("Recent", pick(recent).filter((entry) => !pins.includes(entry.id)).slice(0, 5))}</>}
      </div>
    </aside>
  );
}
