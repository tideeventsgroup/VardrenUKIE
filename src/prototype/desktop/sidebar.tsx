"use client";
import { useBrand } from "@/lib/brand-store";
import type { LabelKey } from "@/domain/brand";
import * as React from "react";
import { ChevronDown, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { cn } from "@/lib/utils";
import type { PortalSection } from "@/components/shell/top-nav";
import { launcherEntries } from "../portal/app-launcher";
import { requestRegisterTab } from "../registers/registers-app";
import { useVardren } from "../store";
import { deskGroups, entryAllowed, type DeskEntry } from "./nav";

const COLLAPSED = "vardren.desk-collapsed", CLOSED_GROUPS = "vardren.desk-groups", ACTIVE = "vardren.desk-entry";

/** Open a destination in the desktop workspace. Shared by sidebar and command menu. */
export function useDeskNavigate() {
  const s = useVardren();
  return React.useCallback((entry: DeskEntry) => {
    if (entry.section) {
      if (entry.tab && (entry.section === "Control" || entry.section === "Records")) requestRegisterTab(entry.tab);
      s.setPortalSection(entry.section);
      try { window.localStorage.setItem(ACTIVE, entry.id); } catch { /* preference only */ }
      window.dispatchEvent(new CustomEvent("vardren:desk-entry", { detail: entry.id }));
    }
  }, [s]);
}

/** Persistent graphite sidebar: collapsible groups, icon-only mode, search entry point. */
export function DesktopSidebar({ visible, onSearch }: { visible: readonly PortalSection[]; onSearch: () => void }) {
  const brand = useBrand();
  const navName = (entry: DeskEntry) => (navLabelKey[entry.id] && brand?.labels?.[navLabelKey[entry.id]]?.trim()) || entry.name;
  const s = useVardren();
  const go = useDeskNavigate();
  const [collapsed, setCollapsed] = React.useState(false);
  const [closed, setClosed] = React.useState<string[]>([]);
  const [activeId, setActiveId] = React.useState("");
  React.useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSED) === "1");
      const raw = JSON.parse(window.localStorage.getItem(CLOSED_GROUPS) ?? "[]"); if (Array.isArray(raw)) setClosed(raw.filter((x) => typeof x === "string"));
      setActiveId(window.localStorage.getItem(ACTIVE) ?? "");
    } catch { /* preferences only */ }
    const onEntry = (event: Event) => setActiveId(String((event as CustomEvent).detail ?? ""));
    window.addEventListener("vardren:desk-entry", onEntry);
    return () => window.removeEventListener("vardren:desk-entry", onEntry);
  }, []);
  const can = s.can as (capability: string) => boolean;
  const byId = new Map(launcherEntries.map((entry) => [entry.id, entry]));
  // The entry highlighted is the last one chosen, as long as it still lives in the open section.
  const current = byId.get(activeId);
  const activeEntry = current && current.section === s.portalSection ? current.id : launcherEntries.find((entry) => entry.section === s.portalSection && entryAllowed(entry, visible, can))?.id;
  const persist = (key: string, value: string) => { try { window.localStorage.setItem(key, value); } catch { /* preference only */ } };
  const toggleGroup = (id: string) => { const next = closed.includes(id) ? closed.filter((x) => x !== id) : [...closed, id]; setClosed(next); persist(CLOSED_GROUPS, JSON.stringify(next)); };
  const toggleSidebar = () => { setCollapsed(!collapsed); persist(COLLAPSED, collapsed ? "0" : "1"); };
  return (
    <aside aria-label="Vardren Desktop" className={cn("hidden shrink-0 flex-col border-r border-nav-border bg-nav text-nav-foreground transition-[width] duration-200 ease-out md:flex", collapsed ? "w-14" : "w-[15.5rem]")}>
      <div className={cn("flex h-12 items-center border-b border-nav-border", collapsed ? "justify-center" : "justify-between px-3")}>
        {!collapsed && <Wordmark tenant tone="auto" height={18} />}
        <button type="button" onClick={toggleSidebar} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} className="grid size-8 place-items-center rounded-md text-nav-muted hover:bg-nav-hover hover:text-nav-foreground">{collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}</button>
      </div>
      <div className="p-2">
        <button type="button" onClick={onSearch} aria-label="Search and commands" className={cn("flex h-8 w-full items-center gap-2 rounded-md border border-nav-border text-sm text-nav-muted hover:bg-nav-hover hover:text-nav-foreground", collapsed ? "justify-center" : "px-2")}>
          <Search className="size-4 shrink-0" />{!collapsed && <><span>Search</span><kbd className="ml-auto rounded border border-nav-border px-1 font-mono text-2xs">⌘K</kbd></>}
        </button>
      </div>
      <nav aria-label="Workspace navigation" className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {deskGroups.map((group) => {
          const entries = group.ids.map((id) => byId.get(id)).filter((entry): entry is DeskEntry => Boolean(entry) && entryAllowed(entry as DeskEntry, visible, can));
          if (!entries.length) return null;
          const open = collapsed || !closed.includes(group.id);
          return (
            <div key={group.id} className="mt-2">
              {!collapsed && <button type="button" onClick={() => toggleGroup(group.id)} aria-expanded={open} className="flex w-full items-center gap-1 rounded-md px-2 py-1 text-2xs font-medium uppercase tracking-wider text-nav-muted hover:text-nav-foreground"><ChevronDown className={cn("size-3 transition-transform", !open && "-rotate-90")} />{group.label}</button>}
              {open && <ul className="grid gap-0.5">
                {entries.map((entry) => {
                  const on = entry.id === activeEntry;
                  return (
                    <li key={entry.id}><button type="button" onClick={() => go(entry)} title={navName(entry)} aria-current={on ? "page" : undefined}
                      className={cn("flex h-8 w-full items-center gap-2.5 rounded-md text-sm transition-colors focus-visible:outline-2 focus-visible:outline-focus", collapsed ? "justify-center" : "px-2", on ? "bg-nav-hover font-medium text-nav-foreground ring-1 ring-nav-border" : "text-nav-muted hover:bg-nav-hover hover:text-nav-foreground")}>
                      <entry.icon className={cn("size-4 shrink-0", on && "text-nav-active")} aria-hidden />{!collapsed && <span className="truncate">{navName(entry)}</span>}
                    </button></li>
                  );
                })}
              </ul>}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}

const navLabelKey: Record<string, LabelKey> = { incidents: "incidents", occurrence: "occurrenceBook", chat: "messages", control: "control", patrols: "patrol", welfare: "welfare", briefings: "briefing", intelligence: "intelligence", cases: "case", clients: "client" };
