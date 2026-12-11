"use client";
import * as React from "react";
import { NotebookPen, AlertTriangle, Eye, FileSignature, Camera, ClipboardList, Stethoscope, HeartHandshake, TriangleAlert, PackageSearch, Lock, Delete } from "lucide-react";
import { MobileHeader } from "@/components/shell/mobile-header";
import { BottomNav, type BottomTab } from "@/components/shell/bottom-nav";
import { OfflineBanner } from "@/components/patterns/states";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Timestamp } from "@/components/ui/ref";
import { Wordmark } from "@/components/brand/wordmark";
import { cn } from "@/lib/utils";
import { useOpero, D } from "../store";
import { screens } from "./screens";

const tabs: BottomTab[] = ["home", "search", "activity", "profile"];

export function MobileApp() {
  const s = useOpero();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const root = s.stack[0].name as BottomTab;
  const Screen = screens[s.screen.name] ?? screens.home;
  const scroller = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [s.screen]);
  const unread = s.notifications.filter((n) => !n.read).length;

  const quick = [
    { label: "Notebook entry", Icon: NotebookPen, go: () => s.nav.push("notebook-new"), show: true },
    { label: s.terms.incident, Icon: AlertTriangle, go: () => s.nav.push("incident-new"), show: true },
    { label: "Sighting", Icon: Eye, go: () => s.nav.push("app", { appId: "sightings", mode: "new" }), show: s.can("intel.read") },
    { label: "Statement", Icon: FileSignature, go: () => s.nav.push("app", { appId: "witness-statement", mode: "new" }), show: true },
    { label: "Evidence", Icon: Camera, go: () => s.nav.push("evidence-new"), show: s.can("evidence") },
    { label: "Medical", Icon: Stethoscope, go: () => s.nav.push(s.can("medical.clinical") ? "eprf" : "app", s.can("medical.clinical") ? { id: "new" } : { appId: "first-aid", mode: "new" }), show: s.can("medical.firstaid") },
    { label: "Welfare check", Icon: HeartHandshake, go: () => s.nav.push("app", { appId: "welfare-check", mode: "new" }), show: true },
    { label: "Hazard", Icon: TriangleAlert, go: () => s.nav.push("app", { appId: "hazard", mode: "new" }), show: s.can("safety") },
    { label: "Lost property", Icon: PackageSearch, go: () => s.nav.push("record-new", { kind: "property" }), show: true },
    { label: "Other form", Icon: ClipboardList, go: () => s.nav.push("forms"), show: true },
  ].filter((q) => q.show);

  return (
    <div className="relative flex h-full flex-col bg-background">
      <MobileHeader organizationName={s.preferences?.branding.showOrganizationName?D.ORG.name:undefined} logo={s.preferences?.branding.logo}
        site={s.site.name} connectivity={s.online ? (s.sync.some((x) => x.state === "syncing") ? "syncing" : "online") : "offline"} unread={unread}
        officer={D.me.name} duty={s.duty} onNotifications={() => setNotifOpen(true)} onProfile={() => s.nav.reset("profile")} onSiteClick={() => s.nav.push("site-info")}
      />
      <ShiftStrip />
      {!s.online && <OfflineBanner pending={s.sync.filter((x) => x.state === "queued").length} lastSync="—" onRetry={s.flushSync} />}
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <Screen key={`${s.stack.length}-${s.screen.name}-${JSON.stringify(s.screen.params ?? {})}`} />
      </div>
      {!(s.screen.name === "app" && s.screen.params?.mode === "new") && <BottomNav
        active={tabs.includes(root) ? root : "home"} activityCount={s.sync.length + unread}
        onChange={(t) => (t === "create" ? setCreateOpen(true) : s.nav.reset(t))}
      />}

      <Drawer open={createOpen} onOpenChange={setCreateOpen}>
        <DrawerContent side="bottom" title="Create" description={`Records are linked to ${s.site.name} and your current ${s.terms.shift.toLowerCase()}.`}>
          <div className="grid grid-cols-3 gap-px bg-border p-px">
            {quick.map(({ label, Icon, go }) => (
              <button key={label} onClick={() => { setCreateOpen(false); go(); }} className="flex aspect-[4/3] flex-col items-center justify-center gap-2 bg-surface px-2 text-center text-xs font-medium hover:bg-surface-hover">
                <Icon className="size-6 text-brand dark:text-light-blue" strokeWidth={1.75} />{label}
              </button>
            ))}
          </div>
        </DrawerContent>
      </Drawer>

      <Drawer open={notifOpen} onOpenChange={(o) => { setNotifOpen(o); if (!o) s.setNotifications((n) => n.map((x) => ({ ...x, read: true }))); }}>
        <DrawerContent side="bottom" title="Notifications">
          <ul className="divide-y divide-border">
            {s.notifications.map((n) => (
              <li key={n.id} className={cn("flex gap-3 px-5 py-3", !n.read && "bg-primary-subtle/40")}>
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.tone === "warning" ? "bg-warning" : n.tone === "critical" ? "bg-critical" : n.read ? "bg-transparent" : "bg-primary")} />
                <div className="min-w-0 flex-1"><p className="text-sm font-medium">{n.title}</p><p className="text-sm text-fg-secondary">{n.body}</p></div>
                <Timestamp iso={n.at} />
              </li>
            ))}
          </ul>
        </DrawerContent>
      </Drawer>

      {s.locked && <LockScreen />}
    </div>
  );
}

function LockScreen() {
  const s = useOpero();
  const [pin, setPin] = React.useState("");
  const press = (d: string) => {
    const p = (pin + d).slice(0, 4);
    setPin(p);
    if (p.length === 4) setTimeout(() => { s.setLocked(false); setPin(""); }, 250);
  };
  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-nav p-6 text-nav-foreground" role="dialog" aria-label="Session locked">
      <Wordmark tone="reverse" height={28} />
      <div className="grid justify-items-center gap-1 text-center">
        <Lock className="size-6 text-nav-muted" />
        <p className="text-lg font-semibold">Session locked</p>
        <p className="text-sm text-nav-muted">{D.me.name} · {D.me.collar}. Enter your PIN to continue. Unsynced drafts remain on this device.</p>
      </div>
      <div className="flex gap-3" aria-label={`${pin.length} of 4 digits entered`}>{[0, 1, 2, 3].map((i) => <span key={i} className={cn("size-3.5 rounded-full border border-nav-muted", i < pin.length && "border-white bg-white")} />)}</div>
      <div className="grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k) => k === "" ? <span key="blank" /> : (
          <button key={k} onClick={() => (k === "del" ? setPin(pin.slice(0, -1)) : press(k))} aria-label={k === "del" ? "Delete" : k}
            className="grid size-16 place-items-center rounded-full bg-nav-hover text-xl font-medium hover:bg-navy-700">{k === "del" ? <Delete className="size-5" /> : k}</button>
        ))}
      </div>
      <p className="text-xs text-nav-muted">Prototype: any four digits unlock.</p>
    </div>
  );
}

/** Terminal-style status line: shift, callsign, time and what is waiting to sync. */
function ShiftStrip() {
  const s = useOpero();
  const [now, setNow] = React.useState<string>("");
  React.useEffect(() => {
    const tick = () => setNow(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
    tick();
    const t = setInterval(tick, 15000);
    return () => clearInterval(t);
  }, []);
  const queued = s.sync.filter((x) => x.state !== "conflict").length;
  const open = s.tasks.filter((t) => !t.done).length;
  return (
    <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap bg-deep-navy px-3 py-1 font-mono text-2xs uppercase tracking-wide text-nav-muted">
      <span className="text-white">{now || "--:--"}</span>
      <span>07:00–19:00</span>
      <span>Q1</span>
      <span>{open} task{open === 1 ? "" : "s"}</span>
      <span className={cn(queued ? "text-warning" : "text-success")}>{queued ? `${queued} to sync` : "All synced"}</span>
      <button onClick={s.flushSync} className="ml-auto shrink-0 rounded-sm border border-nav-muted/50 px-1.5 text-white hover:bg-nav-hover" aria-label={`Sync now. Last sync ${s.lastSync}`}>Sync {s.lastSync}</button>
    </div>
  );
}
