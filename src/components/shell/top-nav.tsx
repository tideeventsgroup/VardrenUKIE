"use client";
import * as React from "react";
import { AlertTriangle, Bell, Grip, BookOpenText, BookMarked, Radio, FolderLock, BarChart3, ChevronDown, Eye, HelpCircle, LayoutDashboard, MessagesSquare, Search, Moon, Settings2, Sun } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/providers/theme-provider";
import { useInstall } from "@/components/providers/pwa";
import { toast } from "@/components/ui/toast";

export const portalNav = ["Overview", "Incidents", "Daily occurrence", "Intelligence", "Communications", "Control", "Records", "Insights", "Codes", "Administration"] as const;
export type PortalSection = (typeof portalNav)[number];

/** Compact horizontal top navigation for the desktop portal. No permanent sidebar. */
export function TopNav({ active, onChange, org = "Northgate Retail Group", user = "Sarah Whitlock", className, onProfile, onMobile, onSignOut, operational = false, unread = 0, onSearch, onNotifications, sections = portalNav, rail = false, onApps, slot }: {
  onApps?: () => void; slot?: React.ReactNode;
  active: PortalSection; onChange?: (s: PortalSection) => void; org?: string; user?: string; className?: string; onProfile?:()=>void; onMobile?:()=>void; onSignOut?:()=>void; operational?:boolean; unread?:number; onSearch?:()=>void; onNotifications?:()=>void; sections?:readonly PortalSection[]; rail?:boolean;
}) {
  const { theme, toggle } = useTheme();
  const pwa = useInstall();
  return (
    <header className={cn("border-b border-border bg-surface text-fg", className)}>
      <div className="flex h-14 items-center gap-3 px-3">
        {onApps && <button type="button" onClick={onApps} aria-label="Open apps" className="grid size-10 shrink-0 place-items-center rounded-md text-fg-secondary hover:bg-surface-hover hover:text-fg"><Grip className="size-5" /></button>}
        <Wordmark tone="auto" height={18} />
        {operational?<span className="hidden items-center gap-1.5 whitespace-nowrap rounded-md border border-border px-2 py-1 text-xs text-fg-muted md:inline-flex">{org}</span>:<button className="hidden items-center gap-1.5 whitespace-nowrap rounded-md border border-border px-2 py-1 text-xs text-fg-muted hover:text-fg md:inline-flex">{org}<ChevronDown className="size-3.5"/></button>}
        {slot}
        <button onClick={onSearch} className="ml-auto hidden h-8 w-72 items-center gap-2 rounded-md bg-surface-sunken ring-1 ring-border px-2.5 text-sm text-fg-muted hover:text-fg lg:flex">
          <Search className="size-4" /> Search records and references
          <kbd className="ml-auto rounded border border-border px-1.5 font-mono text-2xs">⌘K</kbd>
        </button>
        <div className="ml-auto flex items-center gap-0.5 lg:ml-0">
          <button onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} className="grid size-9 place-items-center rounded-md text-fg-muted hover:bg-surface-hover hover:text-fg">
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
          {!operational&&<button aria-label="Help" className="grid size-9 place-items-center rounded-md text-fg-muted hover:bg-surface-hover hover:text-fg"><HelpCircle className="size-4" /></button>}
          <button onClick={onNotifications} aria-label={`Notifications, ${operational?unread:4} unread`} className="relative grid size-9 place-items-center rounded-md text-fg-muted hover:bg-surface-hover hover:text-fg">
            <Bell className="size-4" />
            {(!operational||unread>0)&&<span className="absolute right-2 top-2 size-1.5 rounded-full bg-primary" />}
          </button>
          <DropdownMenu><DropdownMenuTrigger asChild><button aria-label="Account menu" className="ml-1 flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-surface-hover">
            <Avatar name={user} size={26} />
            <span className="hidden whitespace-nowrap text-sm xl:inline">{user}</span>
          </button></DropdownMenuTrigger><DropdownMenuContent align="end">
            {(pwa.canInstall || pwa.ios) && <DropdownMenuItem onSelect={() => { if (pwa.canInstall) void pwa.install(); else toast({ title: "Install Opero on this device", description: "Tap the Share button in Safari, then choose Add to Home Screen." }); }}>Install Opero app</DropdownMenuItem>}
            {(pwa.push === "on" || pwa.push === "off" || pwa.push === "blocked") && <DropdownMenuItem onSelect={() => { void pwa.togglePush().then((message) => toast({ title: "Alerts", description: message })); }}>{pwa.push === "on" ? "Turn off alerts on this device" : "Turn on alerts on this device"}</DropdownMenuItem>}
            <DropdownMenuItem onSelect={onProfile}>Profile and account security</DropdownMenuItem>
            <DropdownMenuItem onSelect={onMobile}>Mobile workspace</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => window.dispatchEvent(new Event("opero:lock"))}>Lock device</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => window.dispatchEvent(new Event("opero:set-pin"))}>Set or change PIN</DropdownMenuItem>
            <DropdownMenuItem onSelect={onSignOut}>Sign out</DropdownMenuItem>
          </DropdownMenuContent></DropdownMenu>
        </div>
      </div>
      <nav aria-label="Portal" className={cn("flex h-11 items-stretch gap-1 overflow-x-auto border-t border-border px-2 [scrollbar-width:none]", rail && "hidden")}>
        {sections.map((s) => (
          <button
            key={s}
            onClick={() => onChange?.(s)}
            aria-current={active === s ? "page" : undefined}
            className={cn("relative whitespace-nowrap px-3 text-sm font-medium transition-colors", active === s ? "text-fg" : "text-fg-muted hover:text-fg")}
          >
            {s}
            {active === s && <span className="absolute inset-x-2.5 bottom-0 h-0.5 rounded-t-full bg-primary" />}
          </button>
        ))}
      </nav>
    </header>
  );
}

const railIcons = { Overview: LayoutDashboard, Incidents: AlertTriangle, "Daily occurrence": BookOpenText, Intelligence: Eye, Communications: MessagesSquare, Control: Radio, Records: FolderLock, Insights: BarChart3, Codes: BookMarked, Administration: Settings2 } as const;

/** Left navigation rail for the desktop portal (Microsoft 365 style). Small screens use the tab row in TopNav. */
export function PortalRail({ active, sections, onChange, badges = {} }: { active: PortalSection; sections: readonly PortalSection[]; onChange: (s: PortalSection) => void; badges?: Partial<Record<PortalSection, number>> }) {
  return (
    <nav aria-label="Portal sections" className="hidden w-14 shrink-0 flex-col gap-1 border-r border-border bg-surface py-2 md:flex">
      {sections.map((section) => {
        const Icon = railIcons[section]; const on = active === section; const badge = badges[section];
        return (
          <button key={section} type="button" onClick={() => onChange(section)} aria-current={on ? "page" : undefined} title={section}
            className={cn("relative mx-1 flex flex-col items-center gap-0.5 rounded-md px-0 py-2 text-[10px] font-medium leading-tight transition-colors", on ? "bg-primary-subtle text-primary" : "text-fg-secondary hover:bg-surface-hover hover:text-fg")}>
            {on && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary" />}
            <Icon className="size-5" /><span className="text-center">{section === "Daily occurrence" ? "Occurrence" : section === "Communications" ? "Chat" : section === "Administration" ? "Admin" : section === "Codes" ? "Codes" : section}</span>
            {badge ? <span className="absolute right-2 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-critical px-1 text-2xs font-semibold text-white">{badge > 99 ? "99+" : badge}</span> : null}
          </button>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar for phones: the same six sections as the desktop rail, within thumb reach. */
export function PortalBottomBar({ active, sections, onChange, badges = {} }: { active: PortalSection; sections: readonly PortalSection[]; onChange: (s: PortalSection) => void; badges?: Partial<Record<PortalSection, number>> }) {
  return (
    <nav aria-label="Portal sections" className="flex shrink-0 overflow-x-auto border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] [scrollbar-width:none] md:hidden">
      {sections.map((section) => {
        const Icon = railIcons[section]; const on = active === section; const badge = badges[section];
        return (
          <button key={section} type="button" onClick={() => onChange(section)} aria-current={on ? "page" : undefined}
            className={cn("relative flex min-h-14 min-w-[4.5rem] flex-1 flex-col items-center justify-center gap-0.5 px-0.5 text-2xs font-medium", on ? "text-primary" : "text-fg-muted")}>
            {on && <span className="absolute inset-x-3 top-0 h-0.5 rounded-b-full bg-primary" />}
            <Icon className="size-5" /><span className="max-w-full truncate">{section === "Daily occurrence" ? "Occurrence" : section === "Communications" ? "Chat" : section === "Administration" ? "Admin" : section === "Codes" ? "Codes" : section}</span>
            {badge ? <span className="absolute right-1/4 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-critical px-1 text-2xs font-semibold text-white">{badge > 99 ? "99+" : badge}</span> : null}
          </button>
        );
      })}
    </nav>
  );
}
