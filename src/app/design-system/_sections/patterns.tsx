"use client";
import * as React from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { NotebookPen, Camera, AlertTriangle, MapPin, Users, ClipboardCheck, Clock3, Activity } from "lucide-react";
import { Timeline } from "@/components/patterns/timeline";
import { FileUpload } from "@/components/patterns/file-upload";
import { EvidencePreview } from "@/components/patterns/evidence-preview";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PriorityBadge, RecordStateBadge, type Priority, type RecordState } from "@/components/ui/status";
import { Ref, Timestamp } from "@/components/ui/ref";
import { EmptyState, ErrorState, RestrictedState, OfflineBanner, SubmissionConfirmation } from "@/components/patterns/states";
import { RecordSkeleton, Skeleton } from "@/components/ui/skeleton";
import { EmergencyAssist } from "@/components/patterns/emergency-button";
import { MobileHeader } from "@/components/shell/mobile-header";
import { BottomNav, type BottomTab } from "@/components/shell/bottom-nav";
import { TopNav, type PortalSection } from "@/components/shell/top-nav";
import { AppGrid, type AppId } from "@/components/patterns/app-grid";
import { FormBuilder } from "@/components/patterns/form-builder";
import { Button } from "@/components/ui/button";
import { services } from "@/services";
import { Section, Specimen } from "./section";

export function TimelineSection() {
  return (
    <Section id="timeline" title="Timeline" description="Used for the pocket notebook, incident logs and audit trails. Finalised entries show as locked. Corrections appear as separate amendments, never silent edits.">
      <Specimen className="max-w-2xl">
        <Timeline items={[
          { id: "1", at: "2026-12-05T07:00:00Z", title: "Shift started · Queensgate Shopping Centre", icon: Clock3, tone: "info", locked: true, author: "Auto" },
          { id: "2", at: "2026-12-05T09:15:00Z", title: "Patrol of east mall and service yard", body: "Fire exits on service corridor B clear. Shutter at Unit 22 found unsecured; contacted store manager, secured 09:24.", icon: NotebookPen, locked: true, author: "D. Reid" },
          { id: "3", at: "2026-12-05T14:12:00Z", title: "Theft in progress, Unit 14 Boots", body: <>Converted to incident <Ref>INC-QGT-2026-04821</Ref></>, icon: AlertTriangle, tone: "warning", locked: true, author: "D. Reid" },
          { id: "4", at: "2026-12-05T14:58:00Z", title: "Correction: suspect left via east mall exit, not north", body: "Original entry unchanged. Amendment recorded after reviewing CCTV Cam 04.", amendmentOf: "NB-4417-0095", author: "D. Reid" },
          { id: "5", at: "2026-12-05T15:30:00Z", title: "Photographs attached (3)", icon: Camera, author: "D. Reid" },
        ]} />
      </Specimen>
    </Section>
  );
}

export function EvidenceSection() {
  return (
    <Section id="evidence" title="File upload and evidence" description="Upload shows per-file progress, retry and on-device retention. Original evidence is solid and hashed; working copies are dashed and labelled so they cannot be mistaken for the exhibit.">
      <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <Specimen label="Upload"><FileUpload /></Specimen>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          <EvidencePreview kind="cctv" copy="original" reference="EVD-0093-ORIG" title="Cam 04 east mall 14:05–14:20" duration="15:00" hash="9f2c…a41e" />
          <EvidencePreview kind="cctv" copy="working" reference="EVD-0093-WC1" title="Cam 04 clip, redacted faces" duration="01:42" />
          <EvidencePreview kind="photo" copy="original" reference="EVD-0094-ORIG" title="Recovered items at Unit 16" hash="31bd…07c2" />
          <EvidencePreview kind="bwv" copy="original" reference="EVD-0095-ORIG" title="BWV NRG-4417 detention" duration="06:18" hash="c08e…5d19" />
          <EvidencePreview kind="receipt" copy="original" reference="EVD-0096-ORIG" title="Till receipt value £184.00" />
          <EvidencePreview kind="statement" copy="working" reference="STM-0221-D2" title="Witness statement draft 2" />
        </div>
      </div>
    </Section>
  );
}

type Row = { id: string; ref: string; category: string; site: string; priority: Priority; state: RecordState; officer: string; at: string };
const rows: Row[] = [
  ["INC-QGT-2026-04821", "Theft", "Queensgate", "urgent", "in-review", "D. Reid", "2026-12-05T14:12:00Z"],
  ["INC-QGT-2026-04819", "Verbal abuse", "Queensgate", "routine", "submitted", "C. Fraser", "2026-12-05T12:40:00Z"],
  ["INC-HBR-2026-01177", "Assault", "Harbourside", "critical", "in-review", "A. Mensah", "2026-12-05T11:02:00Z"],
  ["INC-QGT-2026-04814", "Suspicious activity", "Queensgate", "routine", "approved", "D. Reid", "2026-12-05T09:51:00Z"],
  ["INC-HBR-2026-01175", "Criminal damage", "Harbourside", "routine", "returned", "L. Kowalski", "2026-12-04T19:22:00Z"],
  ["INC-QGT-2026-04808", "Medical incident", "Queensgate", "urgent", "closed", "C. Fraser", "2026-12-04T16:05:00Z"],
  ["INC-HBR-2026-01170", "Exclusion breach", "Harbourside", "urgent", "approved", "A. Mensah", "2026-12-04T13:47:00Z"],
  ["INC-QGT-2026-04801", "Fraud", "Queensgate", "routine", "draft", "D. Reid", "2026-12-04T10:30:00Z"],
  ["INC-QGT-2026-04797", "Antisocial behaviour", "Queensgate", "routine", "closed", "C. Fraser", "2026-12-03T21:15:00Z"],
  ["INC-HBR-2026-01166", "Safeguarding", "Harbourside", "urgent", "in-review", "L. Kowalski", "2026-12-03T17:58:00Z"],
].map(([ref, category, site, priority, state, officer, at]) => ({ id: ref, ref, category, site, priority: priority as Priority, state: state as RecordState, officer, at }));

const columns: Column<Row>[] = [
  { key: "ref", header: "Reference", cell: (r) => <Ref>{r.ref}</Ref>, sortValue: (r) => r.ref },
  { key: "category", header: "Category", cell: (r) => r.category, sortValue: (r) => r.category },
  { key: "site", header: "Site", cell: (r) => <span className="text-fg-secondary">{r.site}</span>, sortValue: (r) => r.site },
  { key: "priority", header: "Priority", cell: (r) => <PriorityBadge priority={r.priority} />, sortValue: (r) => ["routine", "urgent", "critical"].indexOf(r.priority) },
  { key: "state", header: "Status", cell: (r) => <RecordStateBadge state={r.state} /> },
  { key: "officer", header: "Officer", cell: (r) => r.officer, sortValue: (r) => r.officer },
  { key: "at", header: "Reported", cell: (r) => <Timestamp iso={r.at} withDate />, sortValue: (r) => r.at },
];

const trend = [
  { day: "Mon", theft: 14, abuse: 5, other: 3 }, { day: "Tue", theft: 11, abuse: 7, other: 2 }, { day: "Wed", theft: 17, abuse: 4, other: 5 },
  { day: "Thu", theft: 13, abuse: 6, other: 4 }, { day: "Fri", theft: 21, abuse: 9, other: 3 }, { day: "Sat", theft: 26, abuse: 11, other: 6 }, { day: "Sun", theft: 12, abuse: 3, other: 2 },
];

export function DataSection() {
  return (
    <Section id="data" title="Data tables, KPIs and charts" description="Compact, sortable tables with selection and pagination for desktop. KPI cards are small and factual. Charts use the token palette and avoid decoration.">
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Active incidents", value: "7", delta: "2 critical", Icon: AlertTriangle },
          { label: "Officers on duty", value: "23", delta: "of 26 rostered", Icon: Users },
          { label: "Awaiting review", value: "11", delta: "4 over 24h", Icon: ClipboardCheck },
          { label: "Avg. time to submit", value: "18m", delta: "−6m vs last week", Icon: Activity },
        ].map(({ label, value, delta, Icon }) => (
          <div key={label} className="rounded-lg border border-border bg-surface p-3.5">
            <div className="flex items-center justify-between text-xs text-fg-muted">{label}<Icon className="size-4" /></div>
            <p className="mt-1 text-2xl font-semibold tabular text-fg">{value}</p>
            <p className="text-xs text-fg-secondary">{delta}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <DataTable columns={columns} rows={rows} selectable pageSize={6} onRowClick={() => {}} />
        <Specimen label="Incidents this week by type">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} barCategoryGap={10}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} width={28} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
                <RTooltip cursor={{ fill: "var(--surface-hover)" }} contentStyle={{ background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
                <Bar isAnimationActive={false} dataKey="theft" name="Theft" stackId="a" fill="var(--chart-1)" />
                <Bar isAnimationActive={false} dataKey="abuse" name="Abuse" stackId="a" fill="var(--chart-3)" />
                <Bar isAnimationActive={false} dataKey="other" name="Other" stackId="a" fill="var(--chart-4)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex gap-4 text-xs text-fg-secondary">
            {[["Theft", "var(--chart-1)"], ["Abuse", "var(--chart-3)"], ["Other", "var(--chart-4)"]].map(([l, c]) => <span key={l} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: c }} />{l}</span>)}
          </div>
        </Specimen>
      </div>
    </Section>
  );
}

export function StatesSection() {
  const [sub, setSub] = React.useState<"queued" | "delivered">("queued");
  return (
    <Section id="states" title="System states" description="Every list and record has designed loading, empty, error, restricted and offline states. Unsynchronised information is never shown as submitted.">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Specimen label="Skeleton loading"><div className="grid gap-2"><RecordSkeleton /><RecordSkeleton /><Skeleton className="h-9 w-32" /></div></Specimen>
        <EmptyState title="No active incidents" body="Incidents you create or are assigned to will appear here." action={<Button size="sm">Create incident</Button>} />
        <ErrorState onRetry={() => {}} reference="E-5021-QGT" />
        <RestrictedState reason="This person record contains criminal offence data. Viewing it is logged, and you must record why you need access." onJustify={() => {}} onRequest={() => {}} />
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <OfflineBanner pending={3} lastSync="14:02" onRetry={() => {}} />
          <ul className="divide-y divide-border text-sm">
            {[["NB-4417-0097", "Saved on device"], ["INC-QGT-DRAFT-12", "Waiting to sync"], ["EVD upload 2 files", "Waiting to sync"]].map(([r, s]) => (
              <li key={r} className="flex items-center justify-between px-4 py-2.5"><Ref>{r}</Ref><span className="text-xs text-warning-text">{s}</span></li>
            ))}
            <li className="flex items-center justify-between bg-warning-subtle/50 px-4 py-2.5"><Ref>STM-0221</Ref><span className="text-xs font-medium text-warning-text">Conflict: edited elsewhere · Resolve</span></li>
          </ul>
        </div>
        <div className="rounded-lg border border-border bg-surface">
          <SubmissionConfirmation state={sub} reference="INC-QGT-2026-04822" />
          <div className="flex justify-center gap-2 border-t border-border p-2">
            <Button size="sm" variant={sub === "queued" ? "subtle" : "ghost"} onClick={() => setSub("queued")}>Offline</Button>
            <Button size="sm" variant={sub === "delivered" ? "subtle" : "ghost"} onClick={() => setSub("delivered")}>Delivered</Button>
          </div>
        </div>
      </div>
    </Section>
  );
}

export function EmergencySection() {
  return (
    <Section id="emergency" title="Emergency assistance" description="Press and hold for two seconds; releasing early cancels. The interface only says the alert was delivered once the service confirms receipt, and only says acknowledged once a controller has acknowledged it. If delivery fails it says so plainly and directs the officer to radio or 999.">
      <div className="grid max-w-3xl gap-4 md:grid-cols-2">
        <Specimen label="Live demo (mock service)">
          <EmergencyAssist send={async () => {
            const r = await services.emergency.raiseAlert({ officerId: "off-001", siteId: "site-ql" });
            return { deliveredAt: r.deliveredAt, acknowledgedBy: r.acknowledgedBy };
          }} />
        </Specimen>
        <Specimen label="Delivery failed state">
          <EmergencyAssist send={async () => { await new Promise((r) => setTimeout(r, 900)); throw new Error("offline"); }} />
          <p className="mt-2 text-xs text-fg-muted">Hold to see the failure state.</p>
        </Specimen>
      </div>
    </Section>
  );
}

export function ShellSection() {
  const [tab, setTab] = React.useState<BottomTab>("home");
  const [portal, setPortal] = React.useState<PortalSection>("Overview");
  const order: AppId[] = ["notebook", "incidents", "intelligence", "persons", "vehicles", "exclusions", "evidence", "statements", "patrols", "briefings", "comms", "tasks", "forms", "documents", "site", "safety"];
  return (
    <Section id="navigation" title="Navigation bars and app grid" description="Mobile: navy header with site, connectivity, notifications and duty status; five-destination bottom bar with a central Create action. Desktop: compact horizontal top navigation, no permanent sidebar.">
      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <div className="mx-auto w-full max-w-[380px] overflow-hidden rounded-[22px] border-[6px] border-brand bg-background shadow-overlay dark:border-surface-raised">
          <MobileHeader site="Queensgate Shopping Centre" connectivity="online" unread={3} officer="Daniel Reid" duty="on-duty" />
          <div className="grid gap-3 p-3">
            <div className="flex items-center gap-2 text-xs text-fg-muted"><MapPin className="size-3.5" /> Applications</div>
            <AppGrid order={order} counts={{ briefings: 2, tasks: 4, intelligence: 1 }} />
          </div>
          <BottomNav active={tab} onChange={setTab} activityCount={5} />
        </div>
        <div className="grid content-start gap-4">
          <div className="overflow-hidden rounded-lg border border-border">
            <TopNav active={portal} onChange={setPortal} />
            <div className="flex h-11 items-center gap-4 border-b border-border bg-surface px-4 text-sm">
              <span className="font-semibold text-fg">{portal}</span>
              <span className="text-fg-muted">Contextual secondary navigation lives here</span>
            </div>
            <div className="h-24 bg-background" />
          </div>
          <Specimen label="Offline header state">
            <div className="overflow-hidden rounded-md">
              <MobileHeader site="Harbourside Retail Park" connectivity="offline" unread={0} officer="Callum Fraser" duty="assisting" />
              <OfflineBanner pending={2} lastSync="13:48" />
            </div>
          </Specimen>
        </div>
      </div>
    </Section>
  );
}

export function FormBuilderSection() {
  return (
    <Section id="form-builder" title="Form builder" description="Desktop drag-and-drop builder for administrators. Fields support required rules, conditional display and auto-fill from existing records so officers enter information once.">
      <div className="overflow-x-auto"><div className="min-w-[860px]"><FormBuilder /></div></div>
    </Section>
  );
}
