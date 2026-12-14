"use client";
import * as React from "react";
import { Dialog as D } from "radix-ui";
import { CornerDownLeft, Lock, Moon, Search, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/providers/theme-provider";
import type { PortalSection } from "@/components/shell/top-nav";
import { launcherEntries } from "../portal/app-launcher";
import { useVardren } from "../store";
import { entryAllowed } from "./nav";
import { useDeskNavigate } from "./sidebar";

type Item = { id: string; group: string; label: string; hint?: string; Icon: React.ElementType; run: () => void; keywords?: string };

/** Global command menu (⌘K / Ctrl+K): jump to any workspace, open a record by reference, run an action. */
export function CommandMenu({ open, onOpenChange, visible }: { open: boolean; onOpenChange: (open: boolean) => void; visible: readonly PortalSection[] }) {
  const s = useVardren();
  const go = useDeskNavigate();
  const { toggle } = useTheme();
  const [query, setQuery] = React.useState("");
  const [index, setIndex] = React.useState(0);
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); onOpenChange(!open); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);
  React.useEffect(() => { if (open) { setQuery(""); setIndex(0); } }, [open]);
  const can = s.can as (capability: string) => boolean;
  const close = () => onOpenChange(false);
  const items = React.useMemo<Item[]>(() => {
    const out: Item[] = launcherEntries.filter((entry) => entryAllowed(entry, visible, can)).map((entry) => ({ id: `go-${entry.id}`, group: "Go to", label: entry.name, hint: entry.description, Icon: entry.icon, keywords: String(entry.section ?? ""), run: () => { go(entry); close(); } }));
    if (can("ops.core") || !s.backendUser) {
      for (const incident of s.incidents.slice(0, 200)) out.push({ id: `inc-${incident.id}`, group: "Incidents", label: `${incident.ref} · ${incident.title}`, hint: incident.category, Icon: launcherEntries[1].icon, keywords: `${incident.summary ?? ""}`, run: () => { s.setPortalSection("Incidents"); window.dispatchEvent(new CustomEvent("vardren:open-incident", { detail: incident.ref })); close(); } });
    }
    out.push(
      { id: "act-mobile", group: "Actions", label: "Open Vardren Mobile", Icon: Smartphone, run: () => { s.setSurface("mobile"); s.nav.reset("home"); close(); } },
      { id: "act-theme", group: "Actions", label: "Switch light or dark theme", Icon: Moon, run: () => { toggle(); close(); } },
      { id: "act-lock", group: "Actions", label: "Lock this device", Icon: Lock, run: () => { window.dispatchEvent(new Event("vardren:lock")); close(); } },
    );
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, s.incidents, s.backendUser, s.portalSection]);
  const needle = query.trim().toLowerCase();
  const shown = (needle ? items.filter((item) => `${item.label} ${item.hint ?? ""} ${item.keywords ?? ""}`.toLowerCase().includes(needle)) : items.filter((item) => item.group !== "Incidents")).slice(0, 40);
  const groups = [...new Set(shown.map((item) => item.group))];
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") { event.preventDefault(); setIndex((value) => Math.min(value + 1, shown.length - 1)); }
    if (event.key === "ArrowUp") { event.preventDefault(); setIndex((value) => Math.max(value - 1, 0)); }
    if (event.key === "Enter") { event.preventDefault(); shown[index]?.run(); }
  };
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-overlay" />
        <D.Content aria-describedby={undefined} className="fixed left-1/2 top-[14vh] z-50 w-[min(92vw,38rem)] -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-surface shadow-overlay">
          <D.Title className="sr-only">Command menu</D.Title>
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search className="size-4 text-fg-muted" aria-hidden />
            <input autoFocus value={query} onChange={(event) => { setQuery(event.target.value); setIndex(0); }} onKeyDown={onKeyDown} role="combobox" aria-expanded aria-controls="cmd-list" aria-label="Search destinations, incidents and actions" placeholder="Search or jump to…" className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-fg-muted" />
            <kbd className="rounded border border-border px-1.5 font-mono text-2xs text-fg-muted">Esc</kbd>
          </div>
          <div id="cmd-list" role="listbox" className="max-h-[50vh] overflow-y-auto p-1.5">
            {shown.length === 0 && <p className="px-3 py-6 text-center text-sm text-fg-muted">No matches.</p>}
            {groups.map((group) => (
              <div key={group}>
                <p className="px-2 pb-1 pt-2 text-2xs font-medium uppercase tracking-wider text-fg-muted">{group}</p>
                {shown.map((item, position) => item.group !== group ? null : (
                  <button key={item.id} type="button" role="option" aria-selected={position === index} onMouseMove={() => setIndex(position)} onClick={item.run}
                    className={cn("flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm", position === index ? "bg-surface-hover" : "")}>
                    <item.Icon className="size-4 shrink-0 text-fg-muted" aria-hidden /><span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.hint && <span className="hidden truncate text-xs text-fg-muted sm:block sm:max-w-56">{item.hint}</span>}
                    {position === index && <CornerDownLeft className="size-3.5 text-fg-muted" aria-hidden />}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
