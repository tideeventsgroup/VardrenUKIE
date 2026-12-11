"use client";
import * as React from "react";
import {
  AlertTriangle, Bell, ChevronLeft, ChevronRight, CircleHelp, Clock, LayoutDashboard, LayoutGrid, ListChecks, LogIn, MessagesSquare, MonitorDot,
  Phone, Settings2, Smartphone, Star, Stethoscope, FilePlus2,
} from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { SearchField } from "@/components/ui/search-field";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { dataSource } from "@/services";
import { groupNames, type AppDef, type AppGroup } from "@/config/catalogue";
import { useOpero, D, type Surface } from "./store";

type Go = (id: Surface | "admin") => void;
type Tab = "home" | "favourites" | "recent";
const RECENT_KEY = "opero.recent-apps";

function readRecent(): string[] {
  try { const raw = window.localStorage.getItem(RECENT_KEY); const parsed = raw ? JSON.parse(raw) : []; return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string").slice(0, 12) : []; } catch { return []; }
}
function writeRecent(list: string[]) { try { window.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 12))); } catch { /* storage can be unavailable; recents are a convenience */ } }

export function Launcher({ go }: { go: Go }) {
  const s = useOpero();
  const [tab, setTab] = React.useState<Tab>("home");
  const [expanded, setExpanded] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [helpOpen, setHelpOpen] = React.useState(false);
  const [recent, setRecent] = React.useState<string[]>([]);
  const [hour, setHour] = React.useState<number | null>(null);
  React.useEffect(() => { setRecent(readRecent()); setHour(new Date().getHours()); }, []);

  const canSupervise = s.can("ops.supervise") || s.can("command");
  const unreadChat = D.channels.filter((channel) => !channel.restricted || canSupervise).reduce((sum, channel) => sum + channel.unread, 0);
  const unreadNotifications = s.notifications.filter((item) => !item.read).length;
  const openIncidents = s.incidents.filter((item) => item.status !== "closed");
  const pendingTasks = s.tasks.filter((item) => !item.done);

  const firstName = dataSource === "api" ? (s.backendUser && !s.backendUser.includes("@") ? s.backendUser.split(" ")[0] : "") : D.me.name.split(" ")[0];
  const greeting = hour === null ? "Welcome" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const needle = query.trim().toLowerCase();
  const matches = (app: AppDef) => !needle || `${app.name} ${app.short ?? ""} ${groupNames[app.group]}`.toLowerCase().includes(needle);
  const byId = React.useMemo(() => new Map(s.apps.map((app) => [app.id, app])), [s.apps]);
  const favApps = s.favs.map((id) => byId.get(id)).filter((app): app is AppDef => Boolean(app));
  const recentApps = recent.map((id) => byId.get(id)).filter((app): app is AppDef => Boolean(app));

  const open = (app: AppDef) => {
    const next = [app.id, ...recent.filter((id) => id !== app.id)];
    setRecent(next); writeRecent(next);
    s.nav.reset("home");
    s.openApp(app);
    go("mobile");
  };
  const toggleFav = (app: AppDef) => s.setFavourites(s.favs.includes(app.id) ? s.favs.filter((id) => id !== app.id) : [...s.favs, app.id]);
  const openChat = () => { s.setPortalSection("Communications"); go("portal"); };

  const groups = (Object.keys(groupNames) as AppGroup[]).map((group) => ({ group, apps: s.apps.filter((app) => app.group === group && matches(app)) })).filter((entry) => entry.apps.length);
  const searching = needle.length > 0;

  const workspaces = [
    { id: "mobile", title: "Opero Mobile", body: "Your shift, notebook and forms", Icon: Smartphone, run: () => go("mobile") },
    { id: "command", title: "Opero Command", body: "Control room and live incidents", Icon: MonitorDot, run: () => go("command") },
    { id: "portal", title: "Desktop portal", body: "Records, evidence and reports", Icon: LayoutDashboard, run: () => go("portal") },
    { id: "chat", title: "Chat", body: unreadChat ? `${unreadChat} unread` : "Messages and shared files", Icon: MessagesSquare, run: openChat },
    { id: "admin", title: "Administration", body: "People, modules and audit", Icon: Settings2, run: () => go("admin") },
  ];

  const quick = [
    { label: "Report an incident", Icon: AlertTriangle, run: () => { const app = byId.get("incidents"); if (app) open(app); else go("mobile"); } },
    { label: "Write an occurrence entry", Icon: FilePlus2, run: () => { const app = byId.get("occurrence-book"); if (app) open(app); else go("mobile"); } },
    { label: `Contact ${s.terms.control}`, Icon: Phone, run: () => { s.nav.reset("home"); s.nav.push("safety"); go("mobile"); } },
    { label: "Open chat", Icon: MessagesSquare, run: openChat },
    { label: "Help and support", Icon: CircleHelp, run: () => setHelpOpen(true) },
  ];

  const railItems: { id: Tab | "chat" | "help"; label: string; Icon: React.ElementType; badge?: number; run: () => void; active?: boolean }[] = [
    { id: "home", label: "Home", Icon: LayoutGrid, run: () => setTab("home"), active: tab === "home" },
    { id: "favourites", label: "Favourites", Icon: Star, run: () => setTab("favourites"), active: tab === "favourites" },
    { id: "recent", label: "Recent", Icon: Clock, run: () => setTab("recent"), active: tab === "recent" },
    { id: "chat", label: "Chat", Icon: MessagesSquare, badge: unreadChat, run: openChat },
    { id: "help", label: "Help", Icon: CircleHelp, run: () => setHelpOpen(true) },
  ];

  const tile = (app: AppDef) => (
    <div key={app.id} className="group relative">
      <button type="button" onClick={() => open(app)} className="flex h-full w-full items-center gap-3 rounded-xl border border-border bg-surface p-3.5 text-left transition hover:-translate-y-px hover:border-primary hover:shadow-md focus-visible:outline-2 focus-visible:outline-focus">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-subtle text-primary-subtle-foreground"><app.Icon className="size-5" /></span>
        <span className="min-w-0 flex-1 pr-6"><span className="block truncate text-sm font-semibold">{app.name}</span><span className="block truncate text-xs text-fg-muted">{app.short ?? groupNames[app.group]}</span></span>
        <ChevronRight className="size-4 shrink-0 text-fg-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
      </button>
      <button type="button" aria-label={s.favs.includes(app.id) ? `Remove ${app.name} from favourites` : `Add ${app.name} to favourites`} aria-pressed={s.favs.includes(app.id)} onClick={() => toggleFav(app)}
        className="absolute right-9 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-fg-muted opacity-0 transition hover:bg-surface-hover focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
        <Star className={cn("size-4", s.favs.includes(app.id) && "fill-warning text-warning")} />
      </button>
    </div>
  );
  const grid = (apps: AppDef[]) => <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{apps.map(tile)}</div>;
  const section = (title: string, apps: AppDef[], empty?: string) => (
    <section className="grid gap-3"><h2 className="text-sm font-semibold uppercase tracking-wide text-fg-muted">{title}</h2>{apps.length ? grid(apps) : <p className="rounded-lg border border-dashed border-border p-4 text-sm text-fg-muted">{empty}</p>}</section>
  );

  const status = [
    { label: "Open incidents", value: openIncidents.length, Icon: AlertTriangle, run: () => { s.setPortalSection("Incidents"); go("portal"); } },
    { label: "Unread messages", value: unreadChat, Icon: MessagesSquare, run: openChat },
    { label: "Outstanding tasks", value: pendingTasks.length, Icon: ListChecks, run: () => { s.nav.reset("home"); s.nav.push("tasks"); go("mobile"); } },
    { label: "Unread notifications", value: unreadNotifications, Icon: Bell, run: () => { s.nav.reset("activity"); go("mobile"); } },
  ];

  return (
    <div className="flex h-full bg-background">
      <nav aria-label="Launcher" className={cn("hidden shrink-0 flex-col justify-between bg-nav py-3 text-nav-foreground transition-[width] md:flex", expanded ? "w-52" : "w-16")}>
        <ul className="grid gap-1 px-2">
          {railItems.map(({ id, label, Icon, badge, run, active }) => (
            <li key={id}><button type="button" onClick={run} aria-current={active ? "page" : undefined} title={label}
              className={cn("relative flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-focus", active && "bg-white/15")}>
              <Icon className="size-5 shrink-0" />{expanded && <span className="truncate">{label}</span>}
              {badge ? <span className={cn("grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-2xs font-semibold text-white", expanded ? "ml-auto" : "absolute right-1.5 top-1.5")}>{badge > 99 ? "99+" : badge}</span> : null}
            </button></li>
          ))}
        </ul>
        <div className="px-2"><button type="button" onClick={() => setExpanded((value) => !value)} aria-label={expanded ? "Collapse menu" : "Expand menu"} className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-focus">
          {expanded ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}{expanded && <span>Collapse</span>}
        </button></div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border bg-surface px-4 py-2.5">
          <Wordmark tone="auto" height={26} />
          <div className="mx-auto w-full max-w-xl"><SearchField value={query} onValueChange={setQuery} placeholder="Search applications" aria-label="Search applications" className="rounded-full" /></div>
          <Button size="icon" variant="ghost" aria-label={unreadNotifications ? `Notifications, ${unreadNotifications} unread` : "Notifications"} className="relative" onClick={() => { s.nav.reset("activity"); go("mobile"); }}>
            <Bell />{unreadNotifications > 0 && <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-critical px-1 text-2xs font-semibold text-white">{unreadNotifications > 9 ? "9+" : unreadNotifications}</span>}
          </Button>
          <Button size="icon" variant="ghost" aria-label="Help" className="hidden sm:inline-flex" onClick={() => setHelpOpen(true)}><CircleHelp /></Button>
          <button type="button" aria-label="Account and sign in" onClick={() => go("auth")} className="rounded-full focus-visible:outline-2 focus-visible:outline-focus"><Avatar name={firstName ? `${firstName} ${dataSource === "api" ? "" : D.me.name.split(" ")[1] ?? ""}`.trim() : "Opero"} size={36} /></button>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto grid max-w-[1400px] gap-6 p-4 pb-24 sm:p-6 md:pb-6 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="grid content-start gap-7">
              <section className="relative overflow-hidden rounded-2xl bg-nav p-6 text-nav-foreground sm:p-8" style={{ backgroundImage: "radial-gradient(120% 140% at 100% 0%, rgba(37,99,235,.55) 0%, rgba(37,99,235,0) 55%), linear-gradient(135deg,#101d32 0%,#16294a 100%)" }}>
                <h1 className="font-brand text-2xl font-bold tracking-tight sm:text-3xl">{greeting}{firstName ? `, ${firstName}` : ""}</h1>
                <p className="mt-1 text-sm text-white/75">Select an application to get started.</p>
                <p className="mt-4 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs text-white/80">{s.role.name} · {s.site.name}</p>
              </section>

              {searching ? (groups.length ? groups.map(({ group, apps }) => section(groupNames[group], apps)) : <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-fg-muted">No applications match &ldquo;{query}&rdquo;.</p>) : tab === "favourites" ? (
                section("Favourites", favApps, "Star an application to pin it here.")
              ) : tab === "recent" ? (
                section("Recently used", recentApps, "Applications you open will appear here.")
              ) : (
                <>
                  <section className="grid gap-3"><h2 className="text-sm font-semibold uppercase tracking-wide text-fg-muted">Workspaces</h2>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
                      {workspaces.map(({ id, title, body, Icon, run }) => (
                        <button key={id} type="button" onClick={run} className="group flex items-center gap-3 rounded-xl border border-border bg-surface p-3.5 text-left transition hover:-translate-y-px hover:border-primary hover:shadow-md focus-visible:outline-2 focus-visible:outline-focus">
                          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary text-white"><Icon className="size-5" /></span>
                          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{title}</span><span className="block truncate text-xs text-fg-muted">{body}</span></span>
                          <ChevronRight className="size-4 shrink-0 text-fg-muted" aria-hidden />
                        </button>
                      ))}
                    </div>
                  </section>
                  {favApps.length > 0 && section("Favourites", favApps)}
                  {groups.map(({ group, apps }) => section(groupNames[group], apps))}
                  {s.hiddenCount > 0 && <p className="text-xs text-fg-muted">{s.hiddenCount} more application{s.hiddenCount === 1 ? " is" : "s are"} not available for your role.</p>}
                  {dataSource === "mock" && (
                    <button type="button" onClick={() => { s.setRoleId("paramedic"); s.setEnvId("events"); s.setFavourites(null); s.nav.reset("home"); s.nav.push("medical"); go("mobile"); }} className="flex items-center gap-3 rounded-xl border border-dashed border-border p-3.5 text-left text-sm hover:border-primary">
                      <Stethoscope className="size-5 text-primary" /><span><span className="font-semibold">Try Opero Medical</span><span className="block text-xs text-fg-muted">Open the demonstration as a paramedic with the full ePRF.</span></span>
                    </button>
                  )}
                </>
              )}
            </div>

            <aside className="grid content-start gap-4">
              <section className="grid gap-1 rounded-xl border border-border bg-surface p-4">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-fg-muted">Organisation</h2>
                <p className="mt-1 text-base font-semibold">{D.ORG.name}</p>
                <p className="text-sm text-fg-secondary">{s.site.name}</p>
                <p className="text-xs text-fg-muted">{s.role.name}{s.duty === "on-duty" ? " · on duty" : ""}</p>
                {dataSource === "api" && !s.backendUser && <Button size="sm" className="mt-2" onClick={() => go("auth")}><LogIn /> Sign in</Button>}
              </section>
              <section className="grid gap-1 rounded-xl border border-border bg-surface p-2">
                <h2 className="px-2 pt-2 text-sm font-semibold uppercase tracking-wide text-fg-muted">Quick links</h2>
                {quick.map(({ label, Icon, run }) => (
                  <button key={label} type="button" onClick={run} className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus"><Icon className="size-4 text-primary" /><span className="flex-1">{label}</span><ChevronRight className="size-4 text-fg-muted" /></button>
                ))}
              </section>
              <section className="grid gap-1 rounded-xl border border-border bg-surface p-2">
                <h2 className="px-2 pt-2 text-sm font-semibold uppercase tracking-wide text-fg-muted">Right now</h2>
                {status.map(({ label, value, Icon, run }) => (
                  <button key={label} type="button" onClick={run} className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus"><Icon className="size-4 text-fg-muted" /><span className="flex-1">{label}</span><span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold tabular", value ? "bg-primary-subtle text-primary-subtle-foreground" : "text-fg-muted")}>{value}</span></button>
                ))}
              </section>
              {recentApps.length > 0 && tab === "home" && !searching && (
                <section className="grid gap-1 rounded-xl border border-border bg-surface p-2">
                  <h2 className="px-2 pt-2 text-sm font-semibold uppercase tracking-wide text-fg-muted">Recently used</h2>
                  {recentApps.slice(0, 4).map((app) => <button key={app.id} type="button" onClick={() => open(app)} className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm hover:bg-surface-hover"><app.Icon className="size-4 text-primary" /><span className="flex-1 truncate">{app.name}</span></button>)}
                </section>
              )}
            </aside>
          </div>
        </main>

        <nav aria-label="Launcher" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface md:hidden">
          {railItems.map(({ id, label, Icon, badge, run, active }) => (
            <button key={id} type="button" onClick={run} aria-current={active ? "page" : undefined} className={cn("relative flex h-14 flex-col items-center justify-center gap-0.5 text-2xs font-medium", active ? "text-primary" : "text-fg-muted")}>
              <Icon className="size-5" />{label}{badge ? <span className="absolute right-[28%] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-2xs font-semibold text-white">{badge > 99 ? "99+" : badge}</span> : null}
            </button>
          ))}
        </nav>
      </div>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Help and support</DialogTitle><DialogDescription>Finding your way around Opero.</DialogDescription></DialogHeader>
          <ul className="grid gap-2 text-sm text-fg-secondary">
            <li><span className="font-semibold text-fg">Search</span> finds any application you have access to by name or area.</li>
            <li><span className="font-semibold text-fg">Star</span> an application to keep it under Favourites. Recently opened applications are listed under Recent on this device.</li>
            <li><span className="font-semibold text-fg">Chat</span> holds your direct messages, groups and site channels. Drag a file into a conversation to share it.</li>
            <li>If an application is missing, your administrator controls which applications each role can use.</li>
          </ul>
          <Button variant="secondary" onClick={() => setHelpOpen(false)}>Close</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
