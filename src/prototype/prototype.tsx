"use client";
import { SecureAccess } from "@/components/secure-access/secure-access";
import * as React from "react";
import { Info, ArrowRight } from "lucide-react";
import { Toaster } from "@/components/ui/toast";
import { Switch } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { roles } from "@/config/roles";
import { environments } from "@/config/environments";
import { jurisdictions, type JurisdictionId } from "@/config/jurisdictions";
import { OperoStore, useOpero, type Surface } from "./store";
import { ChatAlerts } from "./communications/chat-alerts";
import { MobileApp } from "./mobile/shell";
import { AuthFlow } from "./auth";
import { ManageApp } from "./manage/manage";
import { CommandApp } from "./command/command";
import { PortalApp } from "./portal/portal";
import { Launcher } from "./launcher";
import { dataSource, services } from "@/services";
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
    if (dataSource === "api" && ((id === "manage" && !(s.can("admin") || s.can("ops.supervise") || s.can("command"))) || (id === "admin" && !s.can("admin")) || (id === "command" && !s.can("command")) || (id === "portal" && !s.can("reports") && !s.can("admin")))) {
      toast({ tone: "warning", title: "Access restricted", description: "Your organization has not assigned access to this workspace." }); return;
    }
    if (id === "admin") { s.setSurface("portal"); s.setPortalSection("Administration"); return; }
    if (id === "portal" && s.portalSection === "Administration") s.setPortalSection("Overview");
    s.setSurface(id);
  };
  const leave = () => { void services.session.signOut().catch(() => undefined).finally(() => window.location.reload()); };
  return (
    <div className="flex h-dvh flex-col bg-background text-fg">
      {dataSource === "api" && s.backendUser && s.surface !== "auth" && <SecureAccess identity={s.backendUser} organisation={String((s.site as { name?: string } | undefined)?.name ?? "")} onUnlocked={s.retryRecords} onSignOut={leave} onSwitchAccount={leave} />}
      <div className="min-h-0 flex-1">
        {dataSource === "api" && s.surface !== "auth" && !s.recordsReady
          ? (s.loadError ? <ErrorState title="Records could not load" body={s.loadError} onRetry={s.retryRecords} /> : <EmptyState title="Loading workspace…" body="Retrieving your organization's records." />)
          : <>
        {s.surface !== "auth" && <ChatAlerts />}
        {s.surface === "hub" && <Launcher go={go} />}
        {s.surface === "auth" && <AuthFlow />}
        {s.surface === "mobile" && <MobileStage />}
        {s.surface === "command" && <CommandApp />}
        {s.surface === "portal" && <PortalApp />}
        {s.surface === "manage" && <ManageApp />}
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
