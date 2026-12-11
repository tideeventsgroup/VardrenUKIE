"use client";
import * as React from "react";
import { Bell, ChevronDown, HelpCircle, Search, Moon, Sun } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/providers/theme-provider";

export const portalNav = ["Overview", "Operations", "Incidents", "Daily occurrence", "Intelligence", "Records", "Evidence", "Communications", "Reports", "Administration"] as const;
export type PortalSection = (typeof portalNav)[number];

/** Compact horizontal top navigation for the desktop portal. No permanent sidebar. */
export function TopNav({ active, onChange, org = "Northgate Retail Group", user = "Sarah Whitlock", className, onProfile, onMobile, onSignOut, operational = false, unread = 0, onSearch, onNotifications, sections = portalNav }: {
  active: PortalSection; onChange?: (s: PortalSection) => void; org?: string; user?: string; className?: string; onProfile?:()=>void; onMobile?:()=>void; onSignOut?:()=>void; operational?:boolean; unread?:number; onSearch?:()=>void; onNotifications?:()=>void; sections?:readonly PortalSection[];
}) {
  const { theme, toggle } = useTheme();
  return (
    <header className={cn("bg-nav text-nav-foreground", className)}>
      <div className="flex h-12 items-center gap-4 px-4">
        <Wordmark tone="reverse" height={18} />
        {operational?<span className="hidden items-center gap-1.5 whitespace-nowrap rounded-md border border-nav-border px-2 py-1 text-xs text-nav-muted md:inline-flex">{org}</span>:<button className="hidden items-center gap-1.5 whitespace-nowrap rounded-md border border-nav-border px-2 py-1 text-xs text-nav-muted hover:text-nav-foreground md:inline-flex">{org}<ChevronDown className="size-3.5"/></button>}
        <button onClick={onSearch} className="ml-auto hidden h-8 w-72 items-center gap-2 rounded-md bg-nav-hover px-2.5 text-sm text-nav-muted hover:text-nav-foreground lg:flex">
          <Search className="size-4" /> Search records
          <kbd className="ml-auto rounded border border-nav-border px-1.5 font-mono text-2xs">⌘K</kbd>
        </button>
        <div className="ml-auto flex items-center gap-0.5 lg:ml-0">
          <button onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} className="grid size-9 place-items-center rounded-md text-nav-muted hover:bg-nav-hover hover:text-nav-foreground">
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
          {!operational&&<button aria-label="Help" className="grid size-9 place-items-center rounded-md text-nav-muted hover:bg-nav-hover hover:text-nav-foreground"><HelpCircle className="size-4" /></button>}
          <button onClick={onNotifications} aria-label={`Notifications, ${operational?unread:4} unread`} className="relative grid size-9 place-items-center rounded-md text-nav-muted hover:bg-nav-hover hover:text-nav-foreground">
            <Bell className="size-4" />
            {(!operational||unread>0)&&<span className="absolute right-2 top-2 size-1.5 rounded-full bg-primary" />}
          </button>
          <DropdownMenu><DropdownMenuTrigger asChild><button aria-label="Account menu" className="ml-1 flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-nav-hover">
            <Avatar name={user} size={26} className="bg-navy-700 text-white" />
            <span className="hidden whitespace-nowrap text-sm xl:inline">{user}</span>
          </button></DropdownMenuTrigger><DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onProfile}>Profile and account security</DropdownMenuItem>
            <DropdownMenuItem onSelect={onMobile}>Mobile workspace</DropdownMenuItem>
            <DropdownMenuItem onSelect={onSignOut}>Sign out</DropdownMenuItem>
          </DropdownMenuContent></DropdownMenu>
        </div>
      </div>
      <nav aria-label="Portal" className="flex h-10 items-stretch gap-1 overflow-x-auto border-t border-nav-border px-2">
        {sections.map((s) => (
          <button
            key={s}
            onClick={() => onChange?.(s)}
            aria-current={active === s ? "page" : undefined}
            className={cn("relative whitespace-nowrap px-2.5 text-sm font-medium transition-colors", active === s ? "text-nav-foreground" : "text-nav-muted hover:text-nav-foreground")}
          >
            {s}
            {active === s && <span className="absolute inset-x-2.5 bottom-0 h-0.5 rounded-t-full bg-nav-active" />}
          </button>
        ))}
      </nav>
    </header>
  );
}
