"use client";
import * as React from "react";
import {
  AlertTriangle, Users, Clock, HeartPulse, Download, FileBarChart, ArrowUpRight, Paperclip, Send, Hash, Lock, Megaphone, User, Building2, Radio, Check,
  FileLock2, ShieldCheck, Eye, BookOpenText, ListChecks,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Legend } from "recharts";
import { cn } from "@/lib/utils";
import {toCsv} from "@/lib/csv";
import { TopNav, portalNav, type PortalSection } from "@/components/shell/top-nav";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Ref, Timestamp } from "@/components/ui/ref";
import { PriorityBadge, InfoStatusBadge, RecordStateBadge, RestrictionBadge, StatusDot } from "@/components/ui/status";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/input";
import { SearchField } from "@/components/ui/search-field";
import { EvidencePreview } from "@/components/patterns/evidence-preview";
import { Timeline } from "@/components/patterns/timeline";
import { RestrictedState, EmptyState } from "@/components/patterns/states";
import { toast } from "@/components/ui/toast";
import { services, dataSource } from "@/services";
import { useOpero, D, R } from "../store";
import { FlagChips } from "../records/rms";
import { Occurrence } from "../mobile/ops";
import { AttachmentButton,MessageAttachment } from "../communications/attachments";
import { DirectDialog } from "../communications/direct-dialog";
import { GroupDialog } from "../communications/group-dialog";
import { CommandApp } from "../command/command";
import { AdminApp } from "./admin";
import type { Incident, Intel } from "@/services/mock/data/ops";

export function PortalApp() {
  const s = useOpero();
  const visible=portalNav.filter((section)=>{
    if(dataSource!=="api"||section==="Overview")return true;
    if(section==="Operations")return s.can("command");
    if(section==="Incidents")return s.can("ops.core")&&!s.disabledApps.has("incidents");
    if(section==="Daily occurrence")return s.can("ops.core")&&!s.disabledApps.has("occurrence-book");
    if(section==="Intelligence")return s.can("intel.read")&&!s.disabledApps.has("intel");
    if(section==="Records")return s.can("records.persons")&&!s.disabledApps.has("records");
    if(section==="Evidence")return s.can("evidence")&&!s.disabledApps.has("evidence");
    if(section==="Communications")return s.can("ops.core")&&!s.disabledApps.has("comms");
    if(section==="Reports")return s.can("reports")||s.can("admin");
    return s.can("admin");
  });
  const navKey=visible.join("|");
  React.useEffect(()=>{if(!visible.includes(s.portalSection))s.setPortalSection("Overview");},[navKey,s.portalSection,s.setPortalSection]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex h-full flex-col">
      <TopNav sections={visible} operational={dataSource === "api"} unread={s.notifications.filter((item)=>!item.read).length} onSearch={()=>{s.setSurface("mobile");s.nav.reset("search");}} onNotifications={()=>{s.setSurface("mobile");s.nav.reset("activity");}} active={s.portalSection} onChange={(x) => s.setPortalSection(x as never)} org={D.ORG.name} user={D.me.name} onProfile={()=>{s.setSurface("mobile");s.nav.reset("profile");}} onMobile={()=>{s.setSurface("mobile");s.nav.reset("home");}} onSignOut={async()=>{try{await s.flushWrites();await services.session.signOut();window.location.reload();}catch(error){toast({tone:"critical",title:"Sign-out failed",description:error instanceof Error?error.message:"Retry sync first."});}}} />
      <div className="min-h-0 flex-1 overflow-y-auto bg-background">
        {s.portalSection === "Overview" && <Overview />}
        {s.portalSection === "Operations" && <div className="h-full"><CommandApp /></div>}
        {s.portalSection === "Incidents" && <Incidents />}
        {s.portalSection === "Daily occurrence" && <div className="mx-auto max-w-5xl"><Occurrence portal/></div>}
        {s.portalSection === "Intelligence" && <Intelligence />}
        {s.portalSection === "Records" && <Records />}
        {s.portalSection === "Evidence" && <EvidencePage />}
        {s.portalSection === "Communications" && <Connect />}
        {s.portalSection === "Reports" && <Reports />}
        {s.portalSection === "Administration" && <AdminApp />}
      </div>
    </div>
  );
}

function Page({ title, sub, actions, children }: { title: string; sub?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1400px] gap-5 p-5 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold tracking-tight">{title}</h1>{sub && <p className="text-sm text-fg-secondary">{sub}</p>}</div>{actions && <div className="flex gap-2">{actions}</div>}</div>
      {children}
    </div>
  );
}
function Panel({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <section className={cn("grid content-start gap-3 rounded-lg border border-border bg-surface p-4", className)}><div className="flex items-center justify-between"><h2 className="text-sm font-semibold">{title}</h2>{action}</div>{children}</section>;
}
const tip = { contentStyle: { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }, cursor: { fill: "var(--surface-hover)" } };
const axis = { tick: { fontSize: 11, fill: "var(--text-muted)" }, stroke: "var(--border)" };

/* ---------- Overview ---------- */
const weekly = [
  { d: "Mon", Security: 14, Medical: 4, Safety: 3 }, { d: "Tue", Security: 11, Medical: 2, Safety: 5 }, { d: "Wed", Security: 17, Medical: 3, Safety: 2 },
  { d: "Thu", Security: 13, Medical: 5, Safety: 4 }, { d: "Fri", Security: 22, Medical: 9, Safety: 3 }, { d: "Sat", Security: 26, Medical: 14, Safety: 6 }, { d: "Sun", Security: 19, Medical: 8, Safety: 4 },
];
const response = [{ w: "W44", m: 6.1 }, { w: "W45", m: 5.8 }, { w: "W46", m: 5.2 }, { w: "W47", m: 4.9 }, { w: "W48", m: 4.6 }, { w: "W49", m: 4.4 }];

function SecurityOverview(){
  const s=useOpero();
  const open=s.incidents.filter((item)=>item.status!=="closed"),pending=s.tasks.filter((item)=>!item.done);
  const today=new Date().toLocaleDateString("en-GB");
  const daily=s.occurrences.filter((item)=>new Date(item.at).toLocaleDateString("en-GB")===today);
  const stats=[{label:"Open incidents",value:open.length,detail:`${open.filter((item)=>item.priority==="critical").length} critical`,Icon:AlertTriangle},{label:"Outstanding tasks",value:pending.length,detail:"Across available sites",Icon:ListChecks},{label:"Occurrences today",value:daily.length,detail:"Visible to your account",Icon:BookOpenText},{label:"Officers on duty",value:s.staff.filter((item)=>item.status!=="off-duty").length,detail:"Based on recorded staff status",Icon:Users}];
  return <Page title="Security operations" sub={`${D.ORG.name} · ${today}`} actions={<Button variant="secondary" onClick={()=>s.setPortalSection("Daily occurrence")}><BookOpenText/>Daily occurrence book</Button>}>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map(({label,value,detail,Icon})=><div key={label} className="grid gap-1 rounded-lg border border-border bg-surface p-4"><span className="flex items-center justify-between text-sm text-fg-secondary">{label}<Icon className="size-4 text-fg-muted"/></span><span className="font-mono text-3xl font-semibold tabular">{value}</span><span className="text-xs text-fg-muted">{detail}</span></div>)}</div>
    <div className="grid gap-4 xl:grid-cols-2"><Panel title="Recent open incidents">{open.length?<div className="grid gap-2">{open.slice(0,5).map((item)=><div key={item.id} className="rounded-md border border-border p-3 text-sm"><span className="font-semibold">{item.title}</span><span className="ml-2"><Ref>{item.ref}</Ref></span><span className="block text-xs text-fg-muted">{item.priority} · {item.status}</span></div>)}</div>:<p className="text-sm text-fg-muted">No open incidents.</p>}</Panel>
    <Panel title="Recent occurrence entries">{s.occurrences.length?<div className="grid gap-2">{[...s.occurrences].sort((a,b)=>b.at.localeCompare(a.at)).slice(0,5).map((item)=><div key={item.id} className="rounded-md border border-border p-3 text-sm"><p className="line-clamp-2">{item.text}</p><p className="mt-1 text-xs text-fg-muted">{item.by} · <Timestamp iso={item.at} withDate/></p></div>)}</div>:<p className="text-sm text-fg-muted">No occurrence entries yet.</p>}</Panel></div>
  </Page>;
}

function Overview() {
  const s = useOpero();
  if(dataSource === "api")return <SecurityOverview/>;
  const open = s.incidents.filter((i) => i.status !== "closed");
  const kpis = [
    { label: "Open incidents", v: open.length, d: `${open.filter((i) => i.priority === "critical").length} critical`, Icon: AlertTriangle },
    { label: "Officers on duty", v: s.staff.filter((x) => x.status !== "off-duty").length, d: `${s.staff.filter((x) => x.status === "available").length} available`, Icon: Users },
    { label: "Median response", v: "4m 24s", d: "−12s on last week", Icon: Clock },
    { label: "Medical incidents tonight", v: s.medical.length, d: `${s.medical.filter((m) => m.ambulance).length} ambulance requests`, Icon: HeartPulse },
  ];
  return (
    <Page title="Overview" sub={`${D.ORG.name} · all sites · Saturday 5 December 2026`} actions={<Button variant="secondary" onClick={() => toast({ title: "Report queued", description: "Daily operational summary (PDF) will be ready shortly." })}><Download /> Daily summary</Button>}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, v, d, Icon }) => (
          <div key={label} className="grid gap-1 rounded-lg border border-border bg-surface p-4">
            <span className="flex items-center justify-between text-sm text-fg-secondary">{label}<Icon className="size-4 text-fg-muted" /></span>
            <span className="font-mono text-3xl font-semibold tabular">{v}</span><span className="text-xs text-fg-muted">{d}</span>
          </div>
        ))}
      </div>
      {s.staff.some((x) => x.status === "needs-assistance") && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-critical bg-critical-subtle p-3 text-sm">
          <StatusDot tone="critical" pulse label="" /><span className="font-semibold">Welfare alert:</span>
          {s.staff.filter((x) => x.status === "needs-assistance").map((x) => <span key={x.id}>{x.name} ({x.callsign}) needs assistance at {x.zone}</span>)}
          <Button size="sm" variant="critical" className="ml-auto" onClick={() => s.setPortalSection("Operations")}>Open in Command</Button>
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Incidents by discipline, last 7 days" className="xl:col-span-2">
          <div className="h-64"><ResponsiveContainer><BarChart data={weekly} margin={{ left: -20, right: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="d" {...axis} /><YAxis {...axis} allowDecimals={false} /><Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Security" stackId="a" fill="var(--chart-1)" /><Bar dataKey="Medical" stackId="a" fill="var(--chart-2)" /><Bar dataKey="Safety" stackId="a" fill="var(--chart-3)" radius={[3, 3, 0, 0]} />
          </BarChart></ResponsiveContainer></div>
        </Panel>
        <Panel title="Median response time (minutes)">
          <div className="h-64"><ResponsiveContainer><LineChart data={response} margin={{ left: -20, right: 8 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="w" {...axis} /><YAxis {...axis} domain={[3, 7]} /><Tooltip {...tip} />
            <Line dataKey="m" name="Minutes" stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart></ResponsiveContainer></div>
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Site performance" className="xl:col-span-2">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-fg-muted"><tr><th className="py-1.5 font-medium">Site</th><th className="font-medium">Open</th><th className="font-medium">On duty</th><th className="font-medium">Patrol compliance</th><th className="font-medium">Reports overdue</th></tr></thead>
            <tbody>{D.sites.map((x, i) => {
              const pc = [96, 100, 91, 88, 100, 82][i];
              return <tr key={x.id} className="border-t border-border"><td className="py-2 font-medium">{x.name}</td><td className="font-mono tabular">{s.incidents.filter((y) => y.siteId === x.id && y.status !== "closed").length}</td><td className="font-mono tabular">{s.staff.filter((y) => y.siteId === x.id).length}</td>
                <td><span className="flex items-center gap-2"><span className="h-1.5 w-20 overflow-hidden rounded-full bg-neutral-subtle"><span className={cn("block h-full", pc < 90 ? "bg-warning" : "bg-success")} style={{ width: `${pc}%` }} /></span><span className="font-mono text-xs tabular">{pc}%</span></span></td>
                <td className="font-mono tabular">{[0, 2, 0, 1, 0, 3][i]}</td></tr>;
            })}</tbody>
          </table>
        </Panel>
        <Panel title="Recent activity">
          <ul className="grid gap-2.5 text-sm">{s.audit.slice(0, 7).map((a, i) => <li key={i} className="flex gap-2"><Timestamp iso={a.at} /><span className="min-w-0"><span className="font-medium">{a.who}</span> {a.action.toLowerCase()} <Ref>{a.record}</Ref></span></li>)}</ul>
        </Panel>
      </div>
    </Page>
  );
}

/* ---------- Incidents ---------- */
function Incidents() {
  const s = useOpero();
  const [q, setQ] = React.useState("");
  const [sel, setSel] = React.useState<Incident | null>(null);
  const rows = s.incidents.filter((i) => (i.title + i.ref + i.category).toLowerCase().includes(q.toLowerCase()));
  const cols: Column<Incident>[] = [
    { key: "ref", header: "Reference", cell: (r) => <Ref>{r.ref}</Ref>, sortValue: (r) => r.ref },
    { key: "title", header: "Incident", cell: (r) => <span className="font-medium">{r.title}</span>, sortValue: (r) => r.title },
    { key: "cat", header: "Category", cell: (r) => `${r.category} · ${r.sub}`, sortValue: (r) => r.category },
    { key: "site", header: "Site", cell: (r) => D.sites.find((x) => x.id === r.siteId)?.code, sortValue: (r) => r.siteId },
    { key: "p", header: "Priority", cell: (r) => <PriorityBadge priority={r.priority} />, sortValue: (r) => ({ critical: 0, urgent: 1, routine: 2 })[r.priority] },
    { key: "state", header: "Report", cell: (r) => <RecordStateBadge state={r.state === "returned" ? "in-review" : r.state === "closed" ? "approved" : r.state} />, sortValue: (r) => r.state },
    { key: "linked", header: "Linked", cell: (r) => <span className="font-mono tabular">{r.linked.length}</span>, sortValue: (r) => r.linked.length },
    { key: "at", header: "Reported", cell: (r) => <Timestamp iso={r.reportedAt} withDate />, sortValue: (r) => r.reportedAt },
  ];
  return (
    <Page title="Incidents" sub="Universal incident register across every discipline" actions={<Button variant="secondary" onClick={() => toast({ title: "Export started", description: "CSV export is audited." })}><Download /> Export</Button>}>
      <div className="max-w-sm"><SearchField value={q} onValueChange={setQ} placeholder="Search reference, title or category" /></div>
      <DataTable columns={cols} rows={rows} selectable pageSize={10} onRowClick={setSel} activeId={sel?.id} />
      <Drawer open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <DrawerContent side="right" title={sel?.title ?? ""} description={sel?.ref}>
          {sel && <div className="grid gap-4 p-5">
            <div className="flex flex-wrap gap-1.5"><PriorityBadge priority={sel.priority} /><Badge tone="outline">{sel.category} · {sel.sub}</Badge><Badge tone="outline">{sel.discipline}</Badge></div>
            <p className="text-sm">{sel.summary}</p>
            <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-sm"><dt className="text-fg-muted">Site</dt><dd>{D.sites.find((x) => x.id === sel.siteId)?.name} · {sel.zone}</dd><dt className="text-fg-muted">Reported by</dt><dd>{sel.reportedBy}</dd><dt className="text-fg-muted">Assigned</dt><dd>{sel.assigned.join(", ") || "—"}</dd>{sel.police && <><dt className="text-fg-muted">Police ref</dt><dd className="font-mono text-[13px]">{sel.police}</dd></>}</dl>
            <div><p className="mb-2 text-sm font-semibold">Linked records</p>
              <ul className="divide-y divide-border rounded-lg border border-border text-sm">{sel.linked.map((l) => {
                const blocked = l.requires && !s.can(l.requires);
                return <li key={l.id} className="flex items-center gap-2 px-3 py-2">{blocked ? <Lock className="size-4 text-fg-muted" /> : <Check className="size-4 text-success" />}<span className="min-w-0 flex-1 truncate">{blocked && l.access === "medical" ? "Medical assistance provided" : l.title}</span><Ref>{l.ref}</Ref></li>;
              })}</ul>
              <p className="mt-1.5 text-xs text-fg-muted">Each linked record keeps its own permissions. Medical records show as a redacted summary unless you hold clinical access.</p>
            </div>
            <div><p className="mb-2 text-sm font-semibold">Timeline</p><Timeline items={sel.timeline.map((t, i) => ({ id: String(i), at: t.at, title: t.text, body: t.by }))} /></div>
          </div>}
        </DrawerContent>
      </Drawer>
    </Page>
  );
}

/* ---------- Intelligence ---------- */
function Intelligence() {
  const [list, setList] = React.useState(D.intel);
  const [sel, setSel] = React.useState<Intel | null>(null);
  const cols: Column<Intel>[] = [
    { key: "ref", header: "Reference", cell: (r) => <Ref>{r.ref}</Ref>, sortValue: (r) => r.ref },
    { key: "title", header: "Title", cell: (r) => <span className="flex items-center gap-1.5 font-medium">{r.restricted && <FileLock2 className="size-3.5 text-fg-muted" />}{r.title}</span>, sortValue: (r) => r.title },
    { key: "kind", header: "Type", cell: (r) => r.kind, sortValue: (r) => r.kind },
    { key: "grade", header: "Grade", cell: (r) => <span className="font-mono">{r.grade}</span> },
    { key: "info", header: "Basis", cell: (r) => <InfoStatusBadge status={r.info} /> },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "approved" ? "success" : r.status === "pending" ? "warning" : "neutral"}>{r.status}</Badge>, sortValue: (r) => r.status },
    { key: "exp", header: "Review / expiry", cell: (r) => <span className="font-mono text-[13px]">{r.expires}</span>, sortValue: (r) => r.expires },
  ];
  return (
    <Page title="Intelligence" sub="Reports, alerts and briefings. Grading follows your organisation's handling code.">
      <DataTable columns={cols} rows={list} onRowClick={setSel} activeId={sel?.id} />
      <Drawer open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <DrawerContent side="right" title={sel?.title ?? ""} description={sel ? `${sel.kind} · ${sel.ref}` : ""}>
          {sel && <div className="grid gap-4 p-5 text-sm">
            <div className="flex flex-wrap gap-1.5"><InfoStatusBadge status={sel.info} /><Badge tone="outline">Grade {sel.grade}</Badge>{sel.restricted && <RestrictionBadge level="restricted" />}</div>
            <p>{sel.body}</p>
            <dl className="grid grid-cols-[110px_1fr] gap-y-2"><dt className="text-fg-muted">Source</dt><dd>{sel.source}</dd><dt className="text-fg-muted">Distribution</dt><dd>{sel.distribution}</dd><dt className="text-fg-muted">Expires</dt><dd>{sel.expires}</dd></dl>
            {sel.status === "pending" && <div className="flex gap-2">
              <Button onClick={() => { setList((l) => l.map((x) => (x.id === sel.id ? { ...x, status: "approved" } : x))); setSel(null); toast({ tone: "success", title: "Approved for distribution" }); }}><Check /> Approve</Button>
              <Button variant="secondary" onClick={() => { setList((l) => l.map((x) => (x.id === sel.id ? { ...x, status: "rejected" } : x))); setSel(null); }}>Reject</Button>
            </div>}
          </div>}
        </DrawerContent>
      </Drawer>
    </Page>
  );
}

/* ---------- Records ---------- */
function Records() {
  const s = useOpero();
  const openRecord = (ref: string) => { s.setSurface("mobile"); s.nav.reset("record", { ref }); };
  return (
    <Page title="Records" sub="One record per person, vehicle, location, organisation and item of property, linked to every incident it appears in. Access is role-based and every view is audited.">
      <Tabs defaultValue="index">
        <TabsList variant="line"><TabsTrigger value="index">Opero Records</TabsTrigger><TabsTrigger value="reviews">Review queue</TabsTrigger><TabsTrigger value="problems">Problems</TabsTrigger><TabsTrigger value="quality">Data quality</TabsTrigger><TabsTrigger value="exclusions">Exclusions</TabsTrigger><TabsTrigger value="forms">Form submissions</TabsTrigger><TabsTrigger value="medical">Medical</TabsTrigger></TabsList>
        <TabsContent value="index" className="pt-4"><DataTable rows={s.records.filter((r) => !r.mergedInto)} onRowClick={(r) => openRecord(r.ref)} columns={[
          { key: "ref", header: "Reference", cell: (r) => <Ref>{r.ref}</Ref> }, { key: "k", header: "Type", cell: (r) => R.kindLabel[r.kind] },
          { key: "t", header: "Record", cell: (r) => (r.access === "restricted" && !s.can("records.persons") ? <span className="text-fg-muted">Restricted</span> : <span className={cn("font-medium", r.kind === "vehicle" && "font-mono")}>{r.title}</span>) },
          { key: "f", header: "Flags", cell: (r) => <FlagChips r={r} max={2} /> }, { key: "inv", header: "Involvements", cell: (r) => <span className="font-mono text-[13px]">{r.involvements.length}</span> },
          { key: "basis", header: "Basis", cell: (r) => <InfoStatusBadge status={r.info} /> }, { key: "rev", header: "Review by", cell: (r) => <span className="font-mono text-[13px]">{r.review}</span> },
        ]} /></TabsContent>
        <TabsContent value="reviews" className="pt-4"><DataTable rows={s.reviews} columns={[
          { key: "ref", header: "Record", cell: (r) => <Ref>{r.recordRef}</Ref> }, { key: "ty", header: "Type", cell: (r) => r.recordType }, { key: "t", header: "Title", cell: (r) => r.title }, { key: "by", header: "Submitted by", cell: (r) => r.by },
          { key: "c", header: "Checks", cell: (r) => <span className="text-xs">{r.checks.length} · {r.checks.filter((c) => /outstanding|No |not /i.test(c)).length} to look at</span> },
          { key: "st", header: "State", cell: (r) => <Badge tone={r.state === "awaiting" ? "warning" : r.state === "approved" ? "success" : "neutral"}>{r.state}</Badge> },
        ]} /></TabsContent>
        <TabsContent value="problems" className="pt-4"><DataTable rows={s.problems} columns={[
          { key: "ref", header: "Reference", cell: (r) => <Ref>{r.ref}</Ref> }, { key: "t", header: "Problem", cell: (r) => <span className="font-medium">{r.title}</span> }, { key: "o", header: "Owner", cell: (r) => r.owner },
          { key: "a", header: "Actions done", cell: (r) => <span className="font-mono text-[13px]">{r.actions.filter((x) => x.done).length}/{r.actions.length}</span> }, { key: "i", header: "Incidents", cell: (r) => r.incidents.length },
          { key: "st", header: "Status", cell: (r) => <Badge tone={r.status === "open" ? "warning" : "info"}>{r.status}</Badge> }, { key: "rv", header: "Review", cell: (r) => <span className="font-mono text-[13px]">{r.review}</span> },
        ]} /></TabsContent>
        <TabsContent value="quality" className="pt-4"><DataQuality /></TabsContent>
        <TabsContent value="exclusions" className="pt-4"><DataTable rows={D.exclusions} columns={[
          { key: "ref", header: "Reference", cell: (r) => <Ref>{r.ref}</Ref> }, { key: "sub", header: "Subject", cell: (r) => r.subject }, { key: "scope", header: "Scope", cell: (r) => r.scope.join(", ") },
          { key: "st", header: "Status", cell: (r) => <Badge tone={r.status === "active" ? "info" : r.status === "pending" ? "warning" : "neutral"}>{r.status}</Badge> }, { key: "end", header: "Ends", cell: (r) => <span className="font-mono text-[13px]">{r.end}</span> }, { key: "b", header: "Breaches", cell: (r) => r.breaches },
        ]} /></TabsContent>
        <TabsContent value="forms" className="pt-4"><DataTable rows={s.submissions} columns={[
          { key: "ref", header: "Reference", cell: (r) => <Ref>{r.ref}</Ref> }, { key: "t", header: "Form", cell: (r) => r.title }, { key: "inc", header: "Incident", cell: (r) => (r.incidentRef ? <Ref>{r.incidentRef}</Ref> : "—") },
          { key: "st", header: "State", cell: (r) => <Badge tone={r.state === "queued" ? "warning" : "success"}>{r.state === "queued" ? "On device" : r.state}</Badge> }, { key: "at", header: "Submitted", cell: (r) => <Timestamp iso={r.at} withDate /> },
        ]} /></TabsContent>
        <TabsContent value="medical" className="pt-4">
          {s.can("medical.clinical") ? <DataTable rows={s.medical} columns={[
            { key: "ref", header: "Reference", cell: (r) => <Ref>{r.ref}</Ref> }, { key: "p", header: "Patient", cell: (r) => r.patientInitials }, { key: "c", header: "Complaint", cell: (r) => r.complaint }, { key: "d", header: "Documentation", cell: (r) => r.documentation },
          ]} /> : <div className="grid gap-4">
            <RestrictedState reason="Medical records are held in a separate clinical store. Your role sees counts and redacted summaries only." />
            <DataTable rows={s.medical} columns={[
              { key: "ref", header: "Reference", cell: (r) => <Ref>{r.ref}</Ref> }, { key: "inc", header: "Incident", cell: (r) => (r.incidentRef ? <Ref>{r.incidentRef}</Ref> : "—") },
              { key: "sum", header: "Summary", cell: () => <span className="text-fg-muted">Medical assistance provided</span> }, { key: "at", header: "Time", cell: (r) => <Timestamp iso={r.reportedAt} /> },
            ]} />
          </div>}
        </TabsContent>
      </Tabs>
    </Page>
  );
}

/** Possible duplicates (same first name, surname sounds alike) and flags due for review. */
function DataQuality() {
  const s = useOpero();
  const people = s.records.filter((r) => r.kind === "person" && !r.mergedInto);
  const pairs: [typeof people[number], typeof people[number]][] = [];
  people.forEach((a, i) => people.slice(i + 1).forEach((b) => { if (a.title.split(" ")[0].toUpperCase() === b.title.split(" ")[0].toUpperCase() && R.soundsLike(a.title.split(" ").pop()!) === R.soundsLike(b.title.split(" ").pop()!)) pairs.push([a, b]); }));
  const due = s.records.flatMap((r) => r.flags.filter((f) => f.until <= "2027-01-31").map((f) => ({ id: `${r.ref}-${f.id}`, r, f })));
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title={`Possible duplicates · ${pairs.length}`}>
        {pairs.length ? pairs.map(([a, b]) => (
          <div key={a.ref + b.ref} className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-sm">
            <span><Ref>{a.ref}</Ref> {a.title} <span className="text-fg-muted">({a.involvements.length} link{a.involvements.length === 1 ? "" : "s"})</span><br /><Ref>{b.ref}</Ref> {b.title} <span className="text-fg-muted">({b.involvements.length} link{b.involvements.length === 1 ? "" : "s"})</span></span>
            <Button size="sm" variant="secondary" disabled={!s.can("ops.supervise")} onClick={() => { const [keep, drop] = a.involvements.length >= b.involvements.length ? [a, b] : [b, a]; s.setRecords((xs) => xs.map((x) => x.ref === keep.ref ? { ...x, involvements: [...x.involvements, ...drop.involvements], flags: [...x.flags, ...drop.flags], fields: [...x.fields, ["Also recorded as", drop.title] as [string, string]] } : x.ref === drop.ref ? { ...x, mergedInto: keep.ref } : x)); s.log(`Merged ${drop.ref} into this record`, keep.ref); toast({ tone: "success", title: "Merged", description: `${drop.ref} merged into ${keep.ref}.` }); }}>Merge</Button>
          </div>)) : <p className="text-sm text-fg-muted">No possible duplicates.</p>}
        {!s.can("ops.supervise") && <p className="text-xs text-fg-muted">Only supervisors can merge records.</p>}
      </Panel>
      <Panel title={`Flags due for review · ${due.length}`}>
        <DataTable rows={due} columns={[{ key: "r", header: "Record", cell: (x) => <Ref>{x.r.ref}</Ref> }, { key: "f", header: "Flag", cell: (x) => x.f.label }, { key: "u", header: "Review by", cell: (x) => <span className="font-mono text-[13px]">{x.f.until}</span> }, { key: "b", header: "Set by", cell: (x) => x.f.by }]} />
      </Panel>
    </div>
  );
}

/* ---------- Evidence ---------- */
function EvidencePage() {
  const s = useOpero();
  const [selId, setSelId] = React.useState(s.evidence[0]?.id ?? "");
  const sel = s.evidence.find((x) => x.id === selId) ?? s.evidence[0];
  if(!sel)return (
    <Page title="Opero Evidence" sub="Body-worn video, CCTV, photos and uploads in one place. Originals are hashed on upload and never changed. Every view, copy and share is in the chain of custody.">
      <EmptyState title="No evidence yet" body="Captured or uploaded evidence will appear here." action={s.can("evidence")?<Button onClick={()=>{s.setSurface("mobile");s.nav.reset("evidence-new");}}><Paperclip/>Add evidence</Button>:undefined}/>
    </Page>
  );
  const live = (sel.shares ?? []).filter((x) => !x.revoked);
  return (
    <Page title="Opero Evidence" sub="Body-worn video, CCTV, photos and uploads in one place. Originals are hashed on upload and never changed. Every view, copy and share is in the chain of custody.">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <DataTable rows={s.evidence} onRowClick={(r) => setSelId(r.id)} activeId={sel.id} columns={[
          { key: "ref", header: "Evidence ID", cell: (r) => <Ref>{r.ref}</Ref> }, { key: "t", header: "Item", cell: (r) => <span className="font-medium">{r.title}</span> }, { key: "k", header: "Type", cell: (r) => r.kind.toUpperCase() },
          { key: "c", header: "Copy", cell: (r) => <Badge tone={r.copy === "original" ? "solid" : "outline"}>{r.copy}</Badge> }, { key: "inc", header: "Incident", cell: (r) => (r.incident ? <Ref>{r.incident}</Ref> : <Badge tone="warning">Untagged</Badge>) },
          { key: "cat", header: "Categories", cell: (r) => <span className="text-xs">{(r.categories ?? []).join(", ") || "None"}</span> }, { key: "sh", header: "Shared", cell: (r) => <span className="font-mono text-xs">{(r.shares ?? []).filter((x) => !x.revoked).length}</span> },
        ]} />
        <Panel title={sel.title} action={<Ref>{sel.ref}</Ref>}>
          <EvidencePreview kind={sel.kind} copy={sel.copy} reference={sel.ref} title={sel.title} duration={sel.duration} hash={sel.hash} />
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs"><dt className="text-fg-muted">Source</dt><dd>{sel.origin ?? "Upload"}</dd><dt className="text-fg-muted">Owner</dt><dd>{sel.owner ?? "Unknown"}</dd><dt className="text-fg-muted">Retention</dt><dd>{sel.retention ?? "Default"}</dd>{sel.derivedFrom && <><dt className="text-fg-muted">Copy of</dt><dd className="font-mono">{sel.derivedFrom}</dd></>}</dl>
          {live.length > 0 && <div className="grid gap-1 text-xs"><p className="text-sm font-semibold">Shared with police</p>{live.map((x) => <p key={x.id}>{x.to}, {x.force}{x.policeRef ? ` (${x.policeRef})` : ""}{x.pending ? " · awaiting approval" : ""} · expires {x.expires.slice(0, 10)}</p>)}</div>}
          <p className="text-sm font-semibold">Chain of custody</p>
          <ol className="grid gap-2 text-sm">{sel.custody.map((c, i) => <li key={i} className="flex gap-2"><Timestamp iso={c.at} /><span>{c.action}<span className="block text-xs text-fg-muted">{c.who}</span></span></li>)}</ol>
          <div className="flex gap-2"><Button variant="secondary" size="sm" onClick={() => { s.setSurface("mobile"); s.nav.reset("evidence-item", { id: sel.id }); }}>Open in viewer</Button><Button variant="secondary" size="sm" onClick={async () => {
            try {
              await services.evidence.recordAction(sel.ref, "Chain of custody exported as CSV");
              const item = await services.evidence.get(sel.ref);
              if (!item) throw new Error("Evidence is no longer available.");
              const rows = [["Evidence reference","Time","Officer","Action"],...item.custody.map((entry)=>[item.ref,entry.at,entry.who,entry.action])];
              const url=URL.createObjectURL(new Blob([toCsv(rows)],{type:"text/csv;charset=utf-8"}));
              const link=document.createElement("a");link.href=url;link.download=`${item.ref}-custody.csv`;link.click();URL.revokeObjectURL(url);
              toast({title:"Custody report downloaded"});
            } catch(error) {toast({tone:"critical",title:"Custody report unavailable",description:error instanceof Error?error.message:"Try again."});}
          }}><ShieldCheck /> Custody report (CSV)</Button></div>
        </Panel>
      </div>
    </Page>
  );
}

/* ---------- Connect ---------- */
const chIcon = { direct: User, group: Hash, site: Building2, regional: Radio, announcement: Megaphone } as const;
function Connect() {
  const s = useOpero();
  const [ch, setCh] = React.useState("");
  const [channelQuery,setChannelQuery]=React.useState("");
  const [directOpen,setDirectOpen]=React.useState(false);
  const [groupOpen,setGroupOpen]=React.useState(false);
  const [t, setT] = React.useState("");
  const channels=D.channels.filter((channel)=>!channel.restricted||s.can("ops.supervise")||s.can("command"));
  const channel = channels.find((c) => c.id === ch) ?? channels[0];
  const msgs = channel ? s.messages.filter((m) => m.channel === channel.id) : [];
  React.useEffect(()=>{if(channel&&!document.hidden)void s.markChannelRead(channel);},[channel?.id,channel?.unread,channel?.readThrough,s.markChannelRead]); // eslint-disable-line react-hooks/exhaustive-deps
  if(!channel)return <><EmptyState title="No channels yet" body="Start a direct message or group, or ask an administrator to create a channel." action={<div className="flex gap-2"><Button onClick={()=>setDirectOpen(true)}>New direct message</Button><Button variant="secondary" onClick={()=>setGroupOpen(true)}>New group</Button></div>} /><DirectDialog open={directOpen} onOpenChange={setDirectOpen} onCreated={(created)=>setCh(created.id)}/><GroupDialog open={groupOpen} onOpenChange={setGroupOpen} onCreated={(created)=>setCh(created.id)}/></>;
  return (
    <div className="grid h-full grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[280px_minmax(0,1fr)_280px]">
      <DirectDialog open={directOpen} onOpenChange={setDirectOpen} onCreated={(created)=>setCh(created.id)}/>
      <GroupDialog open={groupOpen} onOpenChange={setGroupOpen} onCreated={(created)=>setCh(created.id)}/>
      <aside className="flex flex-col border-r border-border bg-surface">
        <div className="border-b border-border p-3"><p className="font-semibold">Opero Connect</p><div className="mt-2 grid grid-cols-2 gap-1.5"><Button size="sm" variant="secondary" onClick={()=>setDirectOpen(true)}>New message</Button><Button size="sm" variant="secondary" onClick={()=>setGroupOpen(true)}>New group</Button></div><div className="mt-2"><SearchField value={channelQuery} onValueChange={setChannelQuery} placeholder="Search channels" aria-label="Search channels"/></div></div>
        <nav className="min-h-0 flex-1 overflow-y-auto p-2">
          {(["announcement", "site", "regional", "group", "direct"] as const).map((k) => (
            <div key={k} className="mb-2">
              <p className="px-2 py-1 text-2xs font-semibold uppercase tracking-wide text-fg-muted">{{ announcement: "Announcements", site: "Sites", regional: "Regions", group: "Groups and incidents", direct: "Direct messages" }[k]}</p>
              {channels.filter((c) => c.kind === k && c.name.toLowerCase().includes(channelQuery.trim().toLowerCase())).map((c) => { const I = c.incident ? Hash : chIcon[c.kind]; return (
                <button key={c.id} onClick={() => setCh(c.id)} className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm", channel.id === c.id ? "bg-primary-subtle font-medium text-primary-subtle-foreground" : "hover:bg-surface-hover")}>
                  <I className="size-4 shrink-0 text-fg-muted" /><span className="min-w-0 flex-1 truncate">{c.name}</span>{c.restricted && <Lock className="size-3 text-fg-muted" />}{c.unread > 0 && <span className="rounded-full bg-primary px-1.5 text-2xs font-semibold text-white">{c.unread}</span>}
                </button>
              ); })}
            </div>
          ))}
        </nav>
      </aside>
      <section className="flex min-h-0 flex-col">
        <div className="flex items-center gap-2 border-b border-border bg-surface px-4 py-3"><p className="font-semibold">{channel.name}</p>{channel.incident && <Badge tone="info">Incident channel</Badge>}{channel.restricted && <RestrictionBadge level="restricted" />}</div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {msgs.map((m) => (
            <div key={m.id} className="flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-subtle text-xs font-semibold">{m.from.split(" ").map((p) => p[0]).join("").slice(0, 2)}</span>
              <div className="min-w-0"><p className="text-sm"><span className="font-semibold">{m.from}</span> <Timestamp iso={m.at} className="text-xs" /></p><p className="text-sm">{m.text}</p>
                {m.file&&<div className="mt-2"><MessageAttachment message={m}/></div>}
                {m.attachment && <p className="mt-1 inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs"><Paperclip className="size-3" /><Ref>{m.attachment}</Ref></p>}
                {m.ack?.required && <p className="mt-1 text-xs text-fg-muted"><Check className="mr-1 inline size-3" />Acknowledged by {m.ack.by.join(", ")}</p>}</div>
            </div>
          ))}
        </div>
        <div className="border-t border-border bg-surface p-3">
          <div className="flex items-end gap-2 rounded-lg border border-border p-2"><AttachmentButton channelId={channel.id} disabled={channel.kind === "announcement" && !s.can("ops.supervise") && !s.can("command")}/><Textarea rows={1} value={t} onChange={(e) => setT(e.target.value)} placeholder={`Message ${channel.name}`} className="min-h-9 flex-1 resize-none border-0 shadow-none focus-visible:ring-0" />
            <Button size="icon" aria-label="Send" disabled={!t.trim()||(channel.kind === "announcement" && !s.can("ops.supervise") && !s.can("command"))} onClick={() => { s.setMessages((x) => [...x, { id: crypto.randomUUID(), channel: channel.id, from: D.me.name, at: new Date().toISOString(), text: t.trim() }]); setT(""); }}><Send /></Button></div>
          {s.sync.some((item)=>item.id==="messages")&&<p className="mt-1 text-xs text-warning-text">Messages are waiting to sync. Check Sync for details.</p>}
          <p className="mt-1.5 text-2xs text-fg-muted">Messages are retained under your organisation&apos;s communications policy and may be disclosed in investigations.</p>
        </div>
      </section>
      <aside className="hidden flex-col gap-3 overflow-y-auto border-l border-border bg-surface p-4 lg:flex">
        <p className="text-sm font-semibold">Details</p>
        {channel.incident && <Button variant="secondary" size="sm" onClick={() => s.setPortalSection("Incidents")}><ArrowUpRight /> Open {channel.incident}</Button>}
        <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Access</p>
        <p className="text-sm text-fg-secondary">{channel.kind==="direct"?"Only the two participants can read this conversation.":channel.kind==="group"&&channel.participantIds?"Only the selected participants can read this group.":channel.kind==="site"&&channel.siteId?"Available to members assigned to this site.":channel.kind==="site"?"This older channel is organisation-wide.":channel.restricted?"Supervisors and control can read this channel.":"Available to authorised members of the organisation."}</p>
        <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Files</p>
        {msgs.some((message)=>message.file||message.attachment)?msgs.filter((message)=>message.file||message.attachment).map((message)=><div key={message.id}>{message.file?<MessageAttachment message={message}/>:<p className="text-sm"><Paperclip className="inline size-4"/> {message.attachment}</p>}</div>):<p className="text-sm text-fg-muted">No files shared in this channel.</p>}
      </aside>
    </div>
  );
}

/* ---------- Reports ---------- */
function SecurityReports(){
  const s=useOpero();
  if(!s.can("reports")&&!s.can("admin"))return <RestrictedState reason="Your role does not have access to reports."/>;
  const download=(name:string,rows:unknown[][])=>{const url=URL.createObjectURL(new Blob([toCsv(rows)],{type:"text/csv;charset=utf-8"}));const link=document.createElement("a");link.href=url;link.download=name;link.click();URL.revokeObjectURL(url);};
  return <Page title="Security reports" sub="Download the records currently available to your account. These exports contain sensitive operational information.">
    <Panel title="Incident register"><p className="text-sm text-fg-secondary">Up to the latest 1,000 incidents from sites your account can access.</p><Button variant="secondary" onClick={()=>download("opero-incidents.csv",[["Reference","Title","Category","Priority","Status","Site ID","Reported at"],...s.incidents.map((item)=>[item.ref,item.title,item.category,item.priority,item.status,item.siteId,item.reportedAt])])}><Download/>Download incidents CSV</Button></Panel>
    <Panel title="Daily occurrence register"><p className="text-sm text-fg-secondary">Occurrence entries currently loaded for your account. Use the daily occurrence book to filter by site or date.</p><Button variant="secondary" onClick={()=>download("opero-occurrences.csv",[["Reference","Recorded at","Site ID","Author","Category","Entry"],...s.occurrences.map((item)=>[item.ref??item.id,item.at,item.siteId??"Unassigned legacy entry",item.by,item.type,item.text])])}><Download/>Download occurrence CSV</Button></Panel>
  </Page>;
}

function Reports() {
  if(dataSource==="api")return <SecurityReports/>;
  const reports = [
    ...R.REPORTS.map((x) => [x.name, x.desc, x.schedule]),
    ["Daily operational summary", "All sites · PDF", "Scheduled 06:00 daily"], ["Incident trends by category", "Last 90 days · interactive", "On demand"], ["Patrol compliance", "By site and officer", "Weekly, Monday"],
    ["Response times", "Median and 90th percentile by discipline", "Weekly"], ["Medical activity (aggregate)", "No patient-identifiable data", "Per event"], ["Exclusions and breaches", "Active, expiring, breached", "Monthly"],
    ["Evidence disclosure log", "Requests and releases", "Monthly"], ["Officer welfare", "Lone working, assistance requests, check-ins", "Weekly"], ["Audit and access", "Restricted record access with justifications", "Monthly"],
  ];
  return (
    <Page title="Reports" sub="Scheduled and on-demand reports. Exports are watermarked and audited.">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {reports.map(([t, d, w]) => (
          <div key={t} className="grid content-start gap-2 rounded-lg border border-border bg-surface p-4">
            <FileBarChart className="size-5 text-primary" /><p className="font-semibold">{t}</p><p className="text-sm text-fg-secondary">{d}</p><p className="text-xs text-fg-muted">{w}</p>
            <div className="mt-1 flex gap-2"><Button size="sm" variant="secondary" onClick={() => toast({ title: "Generating report", description: t })}><Eye /> View</Button><Button size="sm" variant="ghost" onClick={() => toast({ title: "Export queued", description: `${t} (PDF, audited)` })}><Download /> Export</Button></div>
          </div>
        ))}
      </div>
    </Page>
  );
}

export type { PortalSection };
