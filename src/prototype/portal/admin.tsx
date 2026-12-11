"use client";
import * as React from "react";
import {
  Building2, Languages, MapPin, Users, ShieldCheck, Smartphone, ClipboardList, Tags, BellRing, GitBranch, Archive, ScrollText, Plug, Palette, Lock,
  Check, Minus, Plus, Upload, History, Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/checkbox";
import { Ref, Timestamp } from "@/components/ui/ref";
import { DataTable } from "@/components/ui/data-table";
import { SearchField } from "@/components/ui/search-field";
import { FormBuilder } from "@/components/patterns/form-builder";
import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { toast } from "@/components/ui/toast";
import { dataSource } from "@/services";
import { AccountSecurity } from "../account-security";
import { LiveAdministration } from "./admin-live";
import { environments, type TermKey } from "@/config/environments";
import { roles, type Capability } from "@/config/roles";
import { catalogue, groupNames, type AppGroup } from "@/config/catalogue";
import { templates } from "@/config/forms/templates";
import { useOpero, D } from "../store";
import { jurisdictions, LEGAL_REVIEW_NOTE, type JurisdictionId } from "@/config/jurisdictions";

const sections = [
  { id: "org", label: "Organisation and modules", Icon: Building2 },
  { id: "terms", label: "Terminology", Icon: Languages },
  { id: "sites", label: "Sites", Icon: MapPin },
  { id: "users", label: "Users", Icon: Users },
  { id: "roles", label: "Roles and permissions", Icon: ShieldCheck },
  { id: "devices", label: "Devices", Icon: Smartphone },
  { id: "forms", label: "Forms", Icon: ClipboardList },
  { id: "categories", label: "Incident categories", Icon: Tags },
  { id: "notifications", label: "Notification rules", Icon: BellRing },
  { id: "approvals", label: "Approval workflows", Icon: GitBranch },
  { id: "retention", label: "Retention", Icon: Archive },
  { id: "audit", label: "Audit log", Icon: ScrollText },
  { id: "integrations", label: "Integrations", Icon: Plug },
  { id: "branding", label: "Branding", Icon: Palette },
  { id: "security", label: "Security", Icon: Lock },
] as const;
type Sec = (typeof sections)[number]["id"];

export function AdminApp(){return dataSource==="api"?<LiveAdministration/>:<DemoAdminApp/>;}
function DemoAdminApp() {
  const [sec, setSec] = React.useState<Sec>("org");
  const meta = sections.find((x) => x.id === sec)!;
  return (
    <div className="mx-auto grid max-w-[1400px] gap-6 p-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:p-6">
      <nav aria-label="Administration" className="flex gap-1 overflow-x-auto lg:grid lg:content-start lg:overflow-visible">
        <p className="hidden px-2 pb-1 text-2xs font-semibold uppercase tracking-wide text-fg-muted lg:block">Administration</p>
        {sections.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setSec(id)} aria-current={sec === id ? "page" : undefined} className={cn("flex shrink-0 items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm", sec === id ? "bg-primary-subtle font-medium text-primary-subtle-foreground" : "text-fg-secondary hover:bg-surface-hover")}>
            <Icon className="size-4" />{label}
          </button>
        ))}
      </nav>
      <div className="grid min-w-0 content-start gap-5">
        <h1 className="text-2xl font-semibold tracking-tight">{meta.label}</h1>
        {sec === "org" && <Org />}
        {sec === "terms" && <Terms />}
        {sec === "sites" && <Sites />}
        {sec === "users" && <UsersPage />}
        {sec === "roles" && <RolesMatrix />}
        {sec === "devices" && <Devices />}
        {sec === "forms" && <Forms />}
        {sec === "categories" && <Categories />}
        {sec === "notifications" && <Rules />}
        {sec === "approvals" && <Approvals />}
        {sec === "retention" && <Retention />}
        {sec === "audit" && <AuditLog />}
        {sec === "integrations" && <Integrations />}
        {sec === "branding" && <Branding />}
        {sec === "security" && <Security />}
      </div>
    </div>
  );
}

function Card({ title, sub, children, action }: { title?: string; sub?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return <section className="grid gap-3 rounded-lg border border-border bg-surface p-4">{title && <div className="flex items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">{title}</h2>{sub && <p className="text-xs text-fg-muted">{sub}</p>}</div>{action}</div>}{children}</section>;
}
function Toggle({ label, sub, defaultOn = true }: { label: string; sub?: string; defaultOn?: boolean }) {
  const [on, setOn] = React.useState(defaultOn);
  return <label className="flex items-center justify-between gap-4 py-2.5 text-sm"><span>{label}{sub && <span className="block text-xs text-fg-muted">{sub}</span>}</span><Switch checked={on} onCheckedChange={setOn} /></label>;
}

/* ---------- Organisation and modules ---------- */
function Org() {
  const s = useOpero();
  const toggle = (id: string) => s.setDisabledApps((d) => { const n = new Set(d); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const applyEnv = (envId: string) => {
    const env = environments.find((e) => e.id === envId)!;
    s.setEnvId(env.id);
    s.setDisabledApps(new Set(catalogue.filter((a) => !env.defaultGroups.includes(a.group)).map((a) => a.id)));
    s.setFavourites(null);
    toast({ title: `Environment: ${env.name}`, description: "Default modules and terminology applied. Officers see the change at next sync." });
  };
  return (
    <>
      <Card title={D.ORG.name} sub={`Tenants: ${D.ORG.tenants.join(", ")}`}>
        <label className="grid max-w-md gap-1 text-sm font-medium">Operational environment
          <select className="h-10 rounded-md border border-border bg-surface px-2 text-sm" value={s.envId} onChange={(e) => applyEnv(e.target.value)}>{environments.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
        </label>
        <p className="text-sm text-fg-secondary">{s.env.description}. Applying an environment sets default modules and terminology. You can still change each one below.</p>
      </Card>
      {(Object.keys(groupNames) as AppGroup[]).map((g) => {
        const apps = catalogue.filter((a) => a.group === g);
        const on = apps.filter((a) => !s.disabledApps.has(a.id)).length;
        return (
          <Card key={g} title={groupNames[g]} sub={`${on} of ${apps.length} enabled`} action={<div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => s.setDisabledApps((d) => { const n = new Set(d); apps.forEach((a) => n.delete(a.id)); return n; })}>All on</Button><Button size="sm" variant="ghost" onClick={() => s.setDisabledApps((d) => { const n = new Set(d); apps.forEach((a) => n.add(a.id)); return n; })}>All off</Button></div>}>
            <div className="grid gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
              {apps.map((a) => (
                <label key={a.id} className="flex items-center gap-3 border-b border-border py-2 text-sm">
                  <a.Icon className="size-4 text-fg-muted" /><span className="min-w-0 flex-1 truncate">{a.name}{a.confidential && <Lock className="ml-1 inline size-3 text-fg-muted" />}</span>
                  <Switch checked={!s.disabledApps.has(a.id)} onCheckedChange={() => toggle(a.id)} aria-label={a.name} />
                </label>
              ))}
            </div>
          </Card>
        );
      })}
    </>
  );
}

/* ---------- Terminology ---------- */
function Terms() {
  const s = useOpero();
  const keys: TermKey[] = ["site", "sites", "officer", "officers", "shift", "incident", "incidents", "zone", "subject", "customer", "control", "patrol"];
  return (
    <>
      <Card title="Terminology" sub={`Defaults from ${s.env.name}. Overrides apply across Mobile, Command, the portal, forms and reports.`}>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-fg-muted"><tr><th className="py-2 font-medium">Term</th><th className="font-medium">Environment default</th><th className="font-medium">Your organisation</th></tr></thead>
          <tbody>{keys.map((k) => (
            <tr key={k} className="border-t border-border"><td className="py-2 font-mono text-[13px]">{k}</td><td className="text-fg-secondary">{s.env.terms[k] ?? "(platform default)"}</td>
              <td className="py-1.5"><Input className="h-9 max-w-xs" placeholder={s.terms[k]} value={s.termOverrides[k] ?? ""} onChange={(e) => s.setTermOverrides((o) => ({ ...o, [k]: e.target.value || undefined }))} /></td></tr>
          ))}</tbody>
        </table>
      </Card>
      <Card title="Preview">
        <p className="text-sm">&ldquo;Report an {s.terms.incident.toLowerCase()} at this {s.terms.site.toLowerCase()}. Your {s.terms.shift.toLowerCase()} supervisor and {s.terms.control.toLowerCase()} will be notified. All {s.terms.officers.toLowerCase()} in the {s.terms.zone.toLowerCase()} can see it.&rdquo;</p>
      </Card>
    </>
  );
}

function Sites() {
  const s = useOpero();
  return <>
    <DataTable rows={D.sites} columns={[
    { key: "code", header: "Code", cell: (r) => <span className="font-mono">{r.code}</span> }, { key: "n", header: "Site", cell: (r) => <span className="font-medium">{r.name}</span> },
    { key: "env", header: "Environment", cell: (r) => environments.find((e) => e.id === r.env)?.name }, { key: "c", header: "Client", cell: (r) => r.client }, { key: "z", header: "Zones", cell: (r) => r.zones.length },
    { key: "j", header: "Legal jurisdiction", cell: (r) => (
      <select aria-label={`Jurisdiction for ${r.name}`} className="h-8 rounded-md border border-border bg-surface px-2 text-sm" value={s.jurisdictionBySite[r.id]} onChange={(e) => { s.setJurisdictionBySite((m) => ({ ...m, [r.id]: e.target.value as JurisdictionId })); toast({ title: `${r.name}: ${jurisdictions[e.target.value as JurisdictionId].name}`, description: "Statement wording, signing rules and terms now follow this jurisdiction." }); }}>
        {Object.values(jurisdictions).map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
      </select>
    ) },
  ]} />
    <p className="text-xs text-fg-muted">The jurisdiction controls statement declarations, signing rules and legal terms (for example Procurator Fiscal, complainer and productions in Scotland). {LEGAL_REVIEW_NOTE}</p>
  </>;
}

function UsersPage() {
  const s = useOpero();
  const [q, setQ] = React.useState("");
  return (
    <>
      <div className="flex flex-wrap items-center gap-2"><div className="w-72"><SearchField value={q} onValueChange={setQ} placeholder="Search users" /></div><Button className="ml-auto" onClick={() => toast({ title: "Invitation sent", description: "Prototype: no email is sent." })}><Plus /> Invite user</Button></div>
      <DataTable selectable rows={s.staff.filter((x) => x.name.toLowerCase().includes(q.toLowerCase()))} columns={[
        { key: "n", header: "Name", cell: (r) => <span className="font-medium">{r.name}</span>, sortValue: (r) => r.name }, { key: "c", header: "Employee ID", cell: (r) => <span className="font-mono text-[13px]">{r.collar}</span> },
        { key: "r", header: "Role", cell: (r) => roles.find((x) => x.id === r.role)?.name, sortValue: (r) => r.role }, { key: "s", header: "Site", cell: (r) => D.sites.find((x) => x.id === r.siteId)?.code },
        { key: "q", header: "Qualifications", cell: (r) => <span className="flex flex-wrap gap-1">{roles.find((x) => x.id === r.role)?.qualifications.map((q) => <Badge key={q} tone="outline">{q}</Badge>)}</span> },
        { key: "mfa", header: "MFA", cell: () => <Badge tone="success"><Check /> On</Badge> },
      ]} />
    </>
  );
}

function RolesMatrix() {
  const s = useOpero();
  const caps: { id: Capability; label: string }[] = [
    { id: "ops.core", label: "Core operations" }, { id: "ops.supervise", label: "Supervise and approve" }, { id: "intel.read", label: "Read intelligence" }, { id: "intel.write", label: "Write intelligence" },
    { id: "intel.approve", label: "Approve intelligence" }, { id: "records.persons", label: "Person and vehicle records" }, { id: "evidence", label: "Evidence" }, { id: "security.ops", label: "Security operations" },
    { id: "safety", label: "Health and safety" }, { id: "events", label: "Event operations" }, { id: "medical.firstaid", label: "First aid records" }, { id: "medical.clinical", label: "Clinical records (ePRF)" },
    { id: "medical.medication", label: "Medication administration" }, { id: "medical.review", label: "Clinical review" }, { id: "command", label: "Command" }, { id: "reports", label: "Reports" }, { id: "admin", label: "Administration" },
  ];
  return (
    <Card title="Permissions matrix" sub="Medical capabilities also require a matching qualification on the user's profile.">
      <div className="overflow-x-auto">
        <table className="text-sm">
          <thead><tr><th className="sticky left-0 bg-surface py-2 pr-4 text-left text-xs font-medium text-fg-muted">Capability</th>{roles.map((r) => <th key={r.id} className={cn("h-40 w-10 min-w-10 pb-2 align-bottom text-xs font-medium", r.id === s.roleId && "text-primary")}><span className="mx-auto inline-block whitespace-nowrap" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>{r.name}</span></th>)}</tr></thead>
          <tbody>{caps.map((c) => (
            <tr key={c.id} className="border-t border-border"><td className="sticky left-0 whitespace-nowrap bg-surface py-1.5 pr-4">{c.label}</td>
              {roles.map((r) => <td key={r.id} className={cn("text-center", r.id === s.roleId && "bg-primary-subtle/40")}>{r.caps.includes(c.id) ? <Check className="mx-auto size-4 text-success" aria-label="Allowed" /> : <Minus className="mx-auto size-3.5 text-fg-disabled" aria-label="Not allowed" />}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </Card>
  );
}

function Devices() {
  const [wipe, setWipe] = React.useState<string | null>(null);
  const devices = [
    { id: "OPR-DEV-0193", model: "Zebra TC58", user: "Daniel Reid", seen: "2026-12-05T21:58:00Z", os: "Android 14", ok: true },
    { id: "OPR-DEV-0207", model: "Samsung XCover7", user: "Lena Kowalski", seen: "2026-12-05T22:01:00Z", os: "Android 15", ok: true },
    { id: "OPR-DEV-0144", model: "iPhone 15", user: "Morven Gillies", seen: "2026-12-05T22:02:00Z", os: "iOS 19", ok: true },
    { id: "OPR-DEV-0091", model: "Zebra TC52", user: "Unassigned", seen: "2026-11-28T17:40:00Z", os: "Android 11", ok: false },
  ];
  return (
    <>
      <DataTable rows={devices} columns={[
        { key: "id", header: "Device", cell: (r) => <span className="font-mono text-[13px]">{r.id}</span> }, { key: "m", header: "Model", cell: (r) => r.model }, { key: "u", header: "User", cell: (r) => r.user },
        { key: "os", header: "OS", cell: (r) => <span className="flex items-center gap-1.5">{r.os}{!r.ok && <Badge tone="warning">Update needed</Badge>}</span> }, { key: "s", header: "Last seen", cell: (r) => <Timestamp iso={r.seen} withDate /> },
        { key: "a", header: "", cell: (r) => <Button size="sm" variant="ghost" onClick={() => setWipe(r.id)}><Trash2 /> Remote wipe</Button> },
      ]} />
      <ConfirmDialog open={!!wipe} onOpenChange={(o) => !o && setWipe(null)} destructive title={`Wipe Opero data from ${wipe}?`} description="Unsynced records on the device will be lost. This cannot be undone." typeToConfirm={wipe ?? ""} requireReason confirmLabel="Wipe device" onConfirm={() => toast({ title: "Wipe requested", description: "Runs when the device next connects." })} />
    </>
  );
}

function Forms() {
  const [tab, setTab] = React.useState<"library" | "builder">("library");
  const [q, setQ] = React.useState("");
  const list = templates.filter((t) => t.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="flex gap-1 border-b border-border">{(["library", "builder"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={cn("-mb-px border-b-2 px-3 py-2 text-sm font-medium capitalize", tab === t ? "border-primary text-fg" : "border-transparent text-fg-muted")}>{t === "library" ? `Template library (${templates.length})` : "Form builder"}</button>)}</div>
      {tab === "library" ? <>
        <div className="flex gap-2"><div className="w-72"><SearchField value={q} onValueChange={setQ} placeholder="Search templates" /></div><Button className="ml-auto" onClick={() => setTab("builder")}><Plus /> New form</Button></div>
        <DataTable pageSize={12} rows={list.map((t) => ({ ...t, id: t.id }))} onRowClick={() => setTab("builder")} columns={[
          { key: "n", header: "Form", cell: (r) => <span className="font-medium">{r.name}</span>, sortValue: (r) => r.name }, { key: "c", header: "Category", cell: (r) => r.category, sortValue: (r) => r.category },
          { key: "v", header: "Version", cell: (r) => <span className="font-mono text-[13px]">v{r.version}</span> }, { key: "s", header: "Sections", cell: (r) => r.sections.length },
          { key: "a", header: "Approval", cell: (r) => r.approval ?? "none" }, { key: "conf", header: "Access", cell: (r) => (r.confidential ? <Badge tone="outline"><Lock /> Confidential</Badge> : "Standard") },
          { key: "st", header: "Status", cell: () => <Badge tone="success">Published</Badge> },
        ]} />
      </> : <>
        <FormBuilder />
        <Card title="Version history" sub="Published versions are immutable. Records keep the version they were completed on.">
          <ul className="grid gap-2 text-sm">{[["v3 draft", "Unpublished changes · Sarah Whitlock · today"], ["v2", "Published 14 Nov 2026 · added conditional narrative"], ["v1", "Published 2 Sep 2026"]].map(([v, d]) => <li key={v} className="flex items-center gap-3"><History className="size-4 text-fg-muted" /><span className="w-20 font-mono text-[13px]">{v}</span><span className="text-fg-secondary">{d}</span></li>)}</ul>
          <div className="flex gap-2"><Button onClick={() => toast({ tone: "success", title: "Version 3 published", description: "Devices receive it at next sync. Drafts on v2 can still be completed." })}>Publish v3</Button><Button variant="secondary">Preview on mobile</Button></div>
        </Card>
      </>}
    </>
  );
}

function Categories() {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {Object.entries(D.incidentCategories).map(([c, subs]) => (
        <Card key={c} title={c} sub={`${subs.length} subcategories`}><div className="flex flex-wrap gap-1">{subs.map((x) => <Badge key={x} tone="outline">{x}</Badge>)}<button className="rounded-full border border-dashed border-border px-2 text-xs text-fg-muted">+ Add</button></div></Card>
      ))}
    </div>
  );
}

function Rules() {
  const rules = [
    ["Critical incident created", "Notify duty manager and Command by push and SMS"], ["Officer needs assistance", "Alert all officers on site, supervisor and Command"], ["Lone worker timer expired", "Alert Command, then supervisor after 2 minutes"],
    ["Medical incident with ambulance request", "Notify medical lead and event control"], ["Exclusion breach reported", "Notify site supervisor"], ["Evidence disclosure requested", "Notify evidence officer"],
    ["Mandatory briefing published", "Require acknowledgement from all assigned officers"], ["Clinical record awaiting review", "Notify clinical lead after 12 hours"],
  ];
  return <Card><div className="divide-y divide-border">{rules.map(([t, d]) => <Toggle key={t} label={t} sub={d} />)}</div></Card>;
}

function Approvals() {
  const flows = [
    { n: "Incident report", steps: ["Officer submits", "Supervisor review", "Operations manager (critical only)"] },
    { n: "Intelligence report", steps: ["Author submits", "Intelligence lead grades", "Approved for distribution"] },
    { n: "Exclusion notice", steps: ["Officer drafts", "Supervisor approves", "Served and recorded"] },
    { n: "Patient report form", steps: ["Clinician finalises", "Clinical lead review"] },
    { n: "Evidence disclosure", steps: ["Request logged", "Evidence officer prepares", "Manager approves release"] },
  ];
  return <div className="grid gap-3">{flows.map((f) => <Card key={f.n} title={f.n}><div className="flex flex-wrap items-center gap-2">{f.steps.map((x, i) => <React.Fragment key={x}>{i > 0 && <span className="text-fg-muted">→</span>}<span className="rounded-md border border-border bg-surface-sunken px-2.5 py-1.5 text-sm">{x}</span></React.Fragment>)}</div></Card>)}</div>;
}

function Retention() {
  const rows = [
    { id: "1", t: "Notebook entries", p: "6 years", b: "Legal claims limitation", h: 0 }, { id: "2", t: "Incident reports", p: "6 years", b: "Legal claims limitation", h: 2 },
    { id: "3", t: "Person records (no incident in period)", p: "12 months, then review", b: "Data minimisation", h: 0 }, { id: "4", t: "Exclusion notices", p: "Exclusion end + 12 months", b: "Operational need", h: 0 },
    { id: "5", t: "CCTV and BWV evidence", p: "31 days unless linked", b: "Policy and ICO guidance", h: 3 }, { id: "6", t: "Patient report forms (adult)", p: "Set by clinical governance", b: "Clinical records policy", h: 0 },
    { id: "7", t: "Patient report forms (child)", p: "Set by clinical governance", b: "Clinical records policy", h: 0 }, { id: "8", t: "Communications", p: "2 years", b: "Investigations", h: 1 },
  ];
  return (
    <>
      <DataTable rows={rows} columns={[
        { key: "t", header: "Record type", cell: (r) => <span className="font-medium">{r.t}</span> }, { key: "p", header: "Retention", cell: (r) => r.p }, { key: "b", header: "Basis", cell: (r) => r.b },
        { key: "h", header: "Legal holds", cell: (r) => (r.h ? <Badge tone="warning">{r.h} on hold</Badge> : "—") },
      ]} />
      <p className="text-xs text-fg-muted">Example periods for the prototype only. Set real periods with your data protection officer and clinical governance lead. Medical records are retained in the clinical store under separate rules.</p>
    </>
  );
}

function AuditLog() {
  const s = useOpero();
  const [q, setQ] = React.useState("");
  const rows = s.audit.map((a, i) => ({ ...a, id: String(i) })).filter((a) => (a.who + a.action + a.record).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="flex gap-2"><div className="w-72"><SearchField value={q} onValueChange={setQ} placeholder="Search audit log" /></div><Button variant="secondary" className="ml-auto" onClick={() => toast({ title: "Audit export queued" })}>Export</Button></div>
      <DataTable pageSize={12} rows={rows} columns={[
        { key: "at", header: "Time", cell: (r) => <Timestamp iso={r.at} withDate />, sortValue: (r) => r.at }, { key: "w", header: "User", cell: (r) => r.who }, { key: "a", header: "Action", cell: (r) => r.action },
        { key: "r", header: "Record", cell: (r) => <Ref>{r.record}</Ref> }, { key: "j", header: "Justification", cell: (r) => r.reason ?? "—" },
      ]} />
    </>
  );
}

function Integrations() {
  const list = [["Microsoft Entra ID", "Single sign-on and user provisioning"], ["CCTV / VMS export", "Import clips with hash on ingest"], ["Body-worn video docking", "Automatic ingest from docking stations"], ["HR and rostering", "Shifts and qualifications"], ["Police disclosure portal", "Secure evidence sharing"], ["Webhooks and API", "Push events to your systems"]];
  return <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{list.map(([n, d]) => <Card key={n} title={n} sub={d}><div className="flex items-center justify-between"><Badge tone="neutral">Not connected</Badge><Button size="sm" variant="secondary" onClick={() => toast({ title: "Prototype", description: "No external integrations are connected in this prototype." })}>Configure</Button></div></Card>)}</div>;
}

function Branding() {
  const [colour, setColour] = React.useState("#2563EB");
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card title="Organisation branding" sub="Shown alongside Opero on sign-in, reports and exports. The Opero product identity is not replaced.">
        <div className="grid place-items-center gap-2 rounded-lg border-2 border-dashed border-border p-6 text-sm text-fg-muted"><Upload className="size-6" />Upload organisation logo (SVG or PNG)</div>
        <label className="flex items-center gap-3 text-sm">Accent colour <input type="color" value={colour} onChange={(e) => setColour(e.target.value)} className="h-9 w-14 rounded border border-border" /><span className="font-mono text-[13px]">{colour}</span></label>
        <Toggle label="Show organisation name on mobile header" />
      </Card>
      <Card title="Report preview">
        <div className="rounded-lg border border-border p-4"><div className="flex items-center justify-between border-b pb-2" style={{ borderColor: colour }}><span className="font-brand text-lg font-extrabold">{D.ORG.name}</span><span className="text-xs text-fg-muted">Powered by Opero</span></div><p className="mt-3 text-sm text-fg-secondary">Daily operational summary · 5 December 2026</p></div>
      </Card>
    </div>
  );
}

function Security() {
  if (dataSource === "api") return <div className="grid gap-4 xl:grid-cols-2">
    <AccountSecurity />
    <Card title="Session protection"><p className="text-sm">Opero validates each session on the server. Sessions expire after 8 hours and are revoked on sign-out or account recovery.</p><p className="mt-2 text-xs text-fg-muted">HTTP-only cookies, origin checks, persistent rate limiting, and passwords of at least 12 characters are enforced.</p></Card>
    <Card title="Account storage"><p className="text-sm">Accounts and password hashes stay in the local Opero SQLite database. Supabase Auth is not used.</p></Card>
    <Card title="Offline records"><p className="text-sm">Pending records are encrypted in this browser and scoped to the signed-in account and organization. Server access is checked again when they sync.</p></Card>
  </div>;
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card title="Sign-in"><div className="divide-y divide-border"><Toggle label="Require multi-factor authentication" sub="All users, all surfaces" /><Toggle label="Allow single sign-on (Microsoft)" /><Toggle label="Allow passkeys and biometrics" /><Toggle label="Lock accounts after 5 failed attempts" /></div></Card>
      <Card title="Sessions and devices"><div className="divide-y divide-border"><Toggle label="Lock mobile session after 5 minutes idle" sub="PIN or biometric to unlock" /><Toggle label="Only registered devices can sign in" /><Toggle label="Block screenshots in restricted records" /><Toggle label="Encrypt offline data on device" sub="Always on" /></div></Card>
      <Card title="Privacy"><div className="divide-y divide-border"><Toggle label="Require justification to open restricted records" /><Toggle label="Watermark exports with user and time" /><Toggle label="Separate clinical data store" sub="Required for Opero Medical" /><Toggle label="Subject access request workflow" /></div></Card>
      <Card title="Data residency"><p className="text-sm">United Kingdom (London, primary; Cardiff, secondary)</p><p className="text-xs text-fg-muted">Prototype setting. No data leaves your browser.</p></Card>
    </div>
  );
}
