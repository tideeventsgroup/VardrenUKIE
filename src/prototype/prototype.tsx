"use client";
import * as React from "react";
import { Smartphone, MonitorDot, LayoutDashboard, Settings2, LogIn, Stethoscope, Info, ArrowRight } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { Toaster } from "@/components/ui/toast";
import { Switch } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { roles } from "@/config/roles";
import { environments } from "@/config/environments";
import { jurisdictions, type JurisdictionId } from "@/config/jurisdictions";
import { OperoStore, useOpero, type Surface } from "./store";
import { MobileApp } from "./mobile/shell";
import { AuthFlow } from "./auth";
import { CommandApp } from "./command/command";
import { PortalApp } from "./portal/portal";
import { dataSource } from "@/services";
import { EmptyState, ErrorState } from "@/components/patterns/states";
import { toast } from "@/components/ui/toast";
import { persistOperationalWrites } from "./operational-collection";

export function Prototype() {
  return (
    <OperoStore>
      <Frame />
      <Toaster />
    </OperoStore>
  );
}

function Frame() {
  const s = useOpero();
  const setSurface = s.setSurface;
  React.useEffect(() => {
    if (new URLSearchParams(window.location.search).get("auth") === "update-password") setSurface("auth");
  }, [setSurface]);
  React.useEffect(()=>{const expired=()=>{void persistOperationalWrites().catch(()=>toast({tone:"critical",title:"Pending changes could not be saved",description:"Keep this device open and retry sync after signing in."}));s.prepareWorkspace();s.setBackendIdentity(null);s.setBackendUser(null);s.setSurface("auth");};window.addEventListener("opero:session-expired",expired);return()=>window.removeEventListener("opero:session-expired",expired);},[s.prepareWorkspace,s.setBackendIdentity,s.setBackendUser,s.setSurface]);
  const go = (id: Surface | "admin") => {
    if (dataSource === "api" && !s.backendUser && id !== "auth") { s.setSurface("auth"); return; }
    if (dataSource === "api" && ((id === "admin" && !s.can("admin")) || (id === "command" && !s.can("command")) || (id === "portal" && !s.can("reports") && !s.can("admin")))) {
      toast({ tone: "warning", title: "Access restricted", description: "Your organization has not assigned access to this workspace." }); return;
    }
    if (id === "admin") { s.setSurface("portal"); s.setPortalSection("Administration"); return; }
    if (id === "portal" && s.portalSection === "Administration") s.setPortalSection("Overview");
    s.setSurface(id);
  };
  return (
    <div className="flex h-dvh flex-col bg-background text-fg">
      <div className="min-h-0 flex-1">
        {dataSource === "api" && s.surface !== "auth" && !s.recordsReady
          ? (s.loadError ? <ErrorState title="Records could not load" body={s.loadError} onRetry={s.retryRecords} /> : <EmptyState title="Loading workspace…" body="Retrieving your organization's records." />)
          : <>
        {s.surface === "hub" && <Hub go={go} />}
        {s.surface === "auth" && <AuthFlow />}
        {s.surface === "mobile" && <MobileStage />}
        {s.surface === "command" && <CommandApp />}
        {s.surface === "portal" && <PortalApp />}
        </>}
      </div>
    </div>
  );
}

/* ---------- Mobile in a device frame with demo controls ---------- */
const tours = [
  { label: "Take a witness statement", role: "security-officer", env: "retail", screen: "app", params: { appId: "witness-statement", mode: "new", incident: "INC-QGT-2026-04821", party: "w-lyons", task: "t2" } },
  { label: "Opero Records: search and flags", role: "retail-crime-officer", env: "retail", screen: "records" },
  { label: "Supervisor review queue", role: "supervisor", env: "retail", screen: "reviews" },
  { label: "Problem solving: repeat theft", role: "supervisor", env: "retail", screen: "problem", params: { id: "pb1" } },
  { label: "Book in recovered property", role: "security-officer", env: "retail", screen: "property" },
  { label: "Tag body-worn video in Opero Evidence", role: "security-officer", env: "retail", screen: "shift" },
  { label: "Shift folder and end of shift", role: "security-officer", env: "retail", screen: "shift" },
  { label: "Notebook: record a vehicle", role: "security-officer", env: "retail", screen: "notebook-new", params: { type: "Vehicle" } },
  { label: "Officer statement from notebook", role: "security-officer", env: "retail", screen: "app", params: { appId: "officer-statement", mode: "new", incident: "INC-QGT-2026-04821", task: "t3" } },
  { label: "Notebook to incident", role: "security-officer", env: "retail", screen: "notebook" },
  { label: "Assault with linked records", role: "supervisor", env: "events", screen: "incident", params: { id: "i-1" } },
  { label: "Paramedic ePRF", role: "paramedic", env: "events", screen: "eprf", params: { id: "md1" } },
  { label: "Medical dashboard", role: "medical-responder", env: "medical-provision", screen: "medical" },
  { label: "Crowd and capacity", role: "event-security", env: "events", screen: "crowd" },
  { label: "Intelligence approval", role: "supervisor", env: "retail", screen: "intel" },
  { label: "Exclusions", role: "supervisor", env: "retail", screen: "exclusions" },
  { label: "Patrol checkpoints", role: "security-officer", env: "mobile-patrol", screen: "patrols" },
] as const;

function MobileStage() {
  const s = useOpero();
  const start = (t: (typeof tours)[number]) => {
    s.setRoleId(t.role as never); s.setEnvId(t.env as never); s.setFavourites(null);
    s.nav.reset("home"); setTimeout(() => s.nav.push(t.screen, "params" in t ? { ...t.params } : undefined), 0);
  };
  return (
    <div className="flex h-full justify-center gap-8 overflow-hidden bg-surface-sunken lg:p-6">
      <div className="relative h-full w-full max-w-[430px] overflow-hidden bg-background lg:h-[min(880px,100%)] lg:rounded-[2.4rem] lg:border-[10px] lg:border-deep-navy lg:shadow-2xl">
        <MobileApp />
      </div>
      {dataSource === "mock" && <aside className="hidden w-80 shrink-0 content-start gap-4 overflow-y-auto lg:grid">
        <div className="grid gap-3 rounded-lg border border-border bg-surface p-4">
          <p className="text-sm font-semibold">Demonstration controls</p>
          <label className="grid gap-1 text-xs font-medium text-fg-muted">Role
            <Select value={s.roleId} onValueChange={(v) => { s.setRoleId(v as never); s.setFavourites(null); s.nav.reset("home"); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{roles.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent></Select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-fg-muted">Operational environment
            <Select value={s.envId} onValueChange={(v) => { s.setEnvId(v as never); s.setFavourites(null); s.nav.reset("home"); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{environments.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent></Select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-fg-muted">Legal jurisdiction of {s.site.name}
            <Select value={s.jurisdictionBySite[s.siteId]} onValueChange={(v) => s.setJurisdictionBySite((m) => ({ ...m, [s.siteId]: v as JurisdictionId }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.values(jurisdictions).map((j) => <SelectItem key={j.id} value={j.id}>{j.name}</SelectItem>)}</SelectContent></Select>
          </label>
          <label className="flex items-center justify-between text-sm">Connected<Switch checked={s.online} onCheckedChange={s.setOnline} /></label>
          <p className="text-xs text-fg-muted">{s.apps.length} apps available to this role{s.hiddenCount > 0 && `, ${s.hiddenCount} hidden by permissions`}. Terminology: {s.terms.site}, {s.terms.officer}, {s.terms.incident}.</p>
        </div>
        <div className="grid gap-1 rounded-lg border border-border bg-surface p-2">
          <p className="px-2 pb-1 pt-1.5 text-sm font-semibold">Guided journeys</p>
          {tours.map((t) => (
            <button key={t.label} onClick={() => start(t)} className="flex items-center justify-between rounded-md px-2 py-2 text-left text-sm hover:bg-surface-hover">{t.label}<ArrowRight className="size-4 text-fg-muted" /></button>
          ))}
        </div>
        <p className="flex gap-2 px-1 text-xs text-fg-muted"><Info className="mt-0.5 size-3.5 shrink-0" /> Fictional data. Nothing is sent anywhere. Emergency Assist, ambulance and police steps are simulated.</p>
      </aside>}
    </div>
  );
}

/* ---------- Hub ---------- */
function Hub({ go }: { go: (id: Surface | "admin") => void }) {
  const s = useOpero();
  const cards = [
    { id: "auth" as const, title: "Sign in", body: "Organisation, SSO, MFA, device registration and site selection.", Icon: LogIn },
    { id: "mobile" as const, title: "Opero Mobile", body: "Role-based launcher, notebook, incidents, smart forms, records, comms and safety. Offline-first.", Icon: Smartphone },
    { id: "command" as const, title: "Opero Command", body: "Multi-discipline control room: incident queue, resources, site map, timeline and escalation.", Icon: MonitorDot },
    { id: "portal" as const, title: "Desktop portal", body: "Overview, incidents, intelligence, records, evidence, Connect and reports.", Icon: LayoutDashboard },
    { id: "admin" as const, title: "Administration", body: "Environments, terminology, modules, roles, form builder, retention and audit.", Icon: Settings2 },
  ];
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto grid max-w-5xl gap-10 px-6 py-12">
        <div className="grid gap-3">
          <Wordmark tone="auto" height={44} />
          <p className="font-brand text-2xl font-extrabold tracking-tight">Empowering the frontline.</p>
          <p className="max-w-2xl text-fg-secondary">{dataSource === "api" ? "A frontline operations workspace connected to Supabase for sign-in, organization data, incidents and evidence." : `A universal operations platform for security, events, medical provision, patrols and public safety teams. This clickable prototype runs entirely in your browser with fictional data for ${s.env.name.toLowerCase()} and 18 other environments.`}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ id, title, body, Icon }) => (
            <button key={id} onClick={() => go(id)} className="group grid content-start gap-2 rounded-lg border border-border bg-surface p-5 text-left transition-colors hover:border-primary">
              <Icon className="size-6 text-primary" />
              <span className="text-base font-semibold">{title}</span>
              <span className="text-sm text-fg-secondary">{body}</span>
              <span className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary">Open <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
            </button>
          ))}
          <button onClick={() => { s.setRoleId("paramedic"); s.setEnvId("events"); s.setFavourites(null); s.nav.reset("home"); s.nav.push("medical"); go("mobile"); }} className="group grid content-start gap-2 rounded-lg border border-border bg-surface p-5 text-left transition-colors hover:border-primary">
            <Stethoscope className="size-6 text-primary" />
            <span className="text-base font-semibold">Opero Medical</span>
            <span className="text-sm text-fg-secondary">Medical dashboard and full ePRF with observations, body map, consent and ATMIST/SBAR handover.</span>
            <span className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary">Open as paramedic <ArrowRight className="size-4" /></span>
          </button>
        </div>
        <div className="grid gap-2 rounded-lg border border-border bg-surface p-5 text-sm text-fg-secondary">
          <p className="font-semibold text-fg">About this prototype</p>
          <p>Every screen is clickable. Records you create appear across Mobile, Command and the portal. Switch role or environment to see the launcher, permissions and terminology change. Toggle Offline in the bar above to see queued records and honest sync states.</p>
          <p>There is no real authentication, database, police, ambulance or medical integration. Opero does not suggest diagnoses or treatment.</p>
        </div>
      </div>
    </div>
  );
}
