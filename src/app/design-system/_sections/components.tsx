"use client";
import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Save, Send, Trash2, Mic, Camera, MoreHorizontal, Link2, FileSignature, Eye, AlertTriangle, UserRound, Car, Ban, Radar, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectLabel, SelectGroup } from "@/components/ui/select";
import { SearchField } from "@/components/ui/search-field";
import { Checkbox, Switch } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PriorityBadge, RecordStateBadge, InfoStatusBadge, SyncBadge, RestrictionBadge, ExpiryBadge, StatusDot } from "@/components/ui/status";
import { RecordCard } from "@/components/patterns/record-card";
import { Tabs, TabsList, TabsTrigger, TabsContent, Count } from "@/components/ui/tabs";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Drawer, DrawerTrigger, DrawerContent } from "@/components/ui/drawer";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Tooltip } from "@/components/ui/tooltip";
import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { toast } from "@/components/ui/toast";
import { Ref, Timestamp } from "@/components/ui/ref";
import { Section, Specimen } from "./section";

export function ButtonsSection() {
  return (
    <Section id="buttons" title="Buttons" description="One primary action per view. Critical buttons only for emergencies and destructive operations. Large size (48px) is the default for primary actions in the officer app.">
      <div className="grid gap-4 lg:grid-cols-2">
        <Specimen label="Variants">
          <div className="flex flex-wrap gap-2">
            <Button><Send /> Submit report</Button>
            <Button variant="secondary"><Save /> Save draft</Button>
            <Button variant="subtle"><Link2 /> Link record</Button>
            <Button variant="ghost">Cancel</Button>
            <Button variant="link">View audit trail</Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="critical"><Trash2 /> Delete draft</Button>
            <Button variant="critical-outline">Cancel exclusion</Button>
            <Button loading>Submitting</Button>
            <Button disabled>Disabled</Button>
          </div>
        </Specimen>
        <Specimen label="Sizes and icon buttons">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm">Small 32</Button>
            <Button size="md">Medium 40</Button>
            <Button size="lg">Large 48</Button>
            <Tooltip content="Dictate"><Button size="icon" variant="secondary" aria-label="Dictate"><Mic /></Button></Tooltip>
            <Tooltip content="Take photograph"><Button size="icon" variant="secondary" aria-label="Take photograph"><Camera /></Button></Tooltip>
            <Button size="icon-lg" aria-label="Create"><Plus /></Button>
          </div>
          <Button size="lg" block className="mt-3">Start shift</Button>
        </Specimen>
      </div>
    </Section>
  );
}

const schema = z.object({
  category: z.string().min(1, "Choose a category"),
  occurred: z.string().min(1, "Enter when it happened"),
  location: z.string().min(3, "Enter a location within the site"),
  narrative: z.string().min(30, "Describe what happened in at least 30 characters"),
  policeInformed: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

export function InputsSection() {
  const [q, setQ] = React.useState("");
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { category: "", occurred: "2026-12-05T14:12", location: "", narrative: "", policeInformed: false },
  });
  const onSubmit = async (v: FormValues) => {
    await new Promise((r) => setTimeout(r, 700));
    toast({ tone: "warning", title: "Saved on this device", description: `Queued for sync. ${v.category} report will submit when connection returns.` });
  };
  return (
    <Section id="inputs" title="Inputs and validation" description="Labels above fields, optional fields marked rather than required ones, errors in plain language next to the field. Validated with React Hook Form and Zod. Inputs are 44px on mobile and use 16px text so iOS does not zoom.">
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Specimen label="Example: incident details (try submitting empty)">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category" htmlFor="cat" required error={errors.category?.message}>
                <Controller control={control} name="category" render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="cat" aria-invalid={!!errors.category}><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Acquisitive</SelectLabel>
                        <SelectItem value="Theft">Theft</SelectItem>
                        <SelectItem value="Attempted theft">Attempted theft</SelectItem>
                        <SelectItem value="Fraud">Fraud</SelectItem>
                      </SelectGroup>
                      <SelectGroup>
                        <SelectLabel>Persons</SelectLabel>
                        <SelectItem value="Verbal abuse">Verbal abuse</SelectItem>
                        <SelectItem value="Assault">Assault</SelectItem>
                        <SelectItem value="Safeguarding">Safeguarding</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                )} />
              </Field>
              <Field label="Date and time" htmlFor="occ" required error={errors.occurred?.message} hint="Recorded automatically. Change only if needed.">
                <Input id="occ" type="datetime-local" className="font-mono" aria-invalid={!!errors.occurred} {...register("occurred")} />
              </Field>
            </div>
            <Field label="Location within site" htmlFor="loc" required error={errors.location?.message}>
              <Input id="loc" placeholder="e.g. Unit 14, Boots, ground floor" aria-invalid={!!errors.location} {...register("location")} />
            </Field>
            <Field label="Narrative" htmlFor="nar" required error={errors.narrative?.message} hint="Write what you saw, heard and did, in time order.">
              <Textarea id="nar" aria-invalid={!!errors.narrative} {...register("narrative")} />
            </Field>
            <Controller control={control} name="policeInformed" render={({ field }) => (
              <label className="flex items-center gap-3 rounded-md border border-border p-3">
                <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                <span className="text-sm">Police informed</span>
              </label>
            )} />
            <div className="flex gap-2"><Button type="submit" loading={isSubmitting}>Save and continue</Button><Button type="button" variant="ghost">Discard</Button></div>
          </form>
        </Specimen>
        <div className="grid content-start gap-4">
          <Specimen label="Search field">
            <SearchField value={q} onValueChange={setQ} placeholder="Search persons, vehicles, incidents…" shortcut="/" aria-label="Search records" />
          </Specimen>
          <Specimen label="Toggles">
            <div className="grid gap-3">
              <label className="flex items-center justify-between"><span className="text-sm">Share my location with control</span><Switch defaultChecked /></label>
              <label className="flex items-center justify-between"><span className="text-sm">Voice dictation</span><Switch /></label>
              <div className="flex items-center gap-2"><Checkbox id="c1" defaultChecked /><Label htmlFor="c1" className="font-normal">Include in shift handover</Label></div>
            </div>
          </Specimen>
          <Specimen label="Disabled and read-only">
            <Field label="Officer" htmlFor="ro" required><Input id="ro" value="Daniel Reid · NRG-4417" disabled readOnly /></Field>
          </Specimen>
        </div>
      </div>
    </Section>
  );
}

export function StatusSection() {
  return (
    <Section id="status" title="Status indicators" description="Status is always text plus colour plus icon, never colour alone. Information status separates allegations, observations and verified facts. No scores of criminality or dangerousness are ever shown.">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Specimen label="Incident priority"><div className="flex flex-wrap gap-2"><PriorityBadge priority="routine" /><PriorityBadge priority="urgent" /><PriorityBadge priority="critical" /></div></Specimen>
        <Specimen label="Record lifecycle"><div className="flex flex-wrap gap-2">{(["draft", "submitted", "in-review", "returned", "approved", "finalised", "closed"] as const).map((s) => <RecordStateBadge key={s} state={s} />)}</div></Specimen>
        <Specimen label="Information status"><div className="flex flex-wrap gap-2">{(["verified", "observed", "reported", "unverified"] as const).map((s) => <InfoStatusBadge key={s} status={s} />)}</div></Specimen>
        <Specimen label="Synchronisation"><div className="flex flex-wrap gap-2">{(["local", "queued", "syncing", "synced", "failed", "conflict"] as const).map((s) => <SyncBadge key={s} state={s} />)}</div></Specimen>
        <Specimen label="Access and review"><div className="flex flex-wrap gap-2"><RestrictionBadge level="restricted" /><RestrictionBadge level="sensitive" /><ExpiryBadge label="Review 12 Dec" /><Badge tone="info">Source: Harbourside Retail</Badge></div></Specimen>
        <Specimen label="Presence"><div className="flex flex-wrap gap-4"><StatusDot tone="success" label="On duty" /><StatusDot tone="warning" label="On break" /><StatusDot tone="info" label="Assisting" /><StatusDot tone="critical" pulse label="Needs assistance" /><StatusDot label="Off duty" /></div></Specimen>
      </div>
    </Section>
  );
}

export function RecordCardsSection() {
  return (
    <Section id="records" title="Record cards" description="Every record names its type and reference first, so an officer scanning a list can tell an incident from a sighting or an exclusion at a glance.">
      <div className="grid gap-3 md:grid-cols-2">
        <RecordCard icon={AlertTriangle} type="Incident" reference="INC-QGT-2026-04821" title="Theft · Unit 14, Boots" accent="warning" meta={<>Daniel Reid · <Timestamp iso="2026-12-05T14:12:00Z" /></>} badges={<><PriorityBadge priority="urgent" /><RecordStateBadge state="in-review" /><SyncBadge state="synced" /></>} onClick={() => {}} />
        <RecordCard icon={UserRound} type="Person" reference="PER-0412" title="Unidentified male · ref UM-0412" meta="Linked to 3 incidents · last seen 2 Dec" badges={<><InfoStatusBadge status="observed" /><Badge tone="critical">Active exclusion</Badge><RestrictionBadge level="restricted" /></>} onClick={() => {}} />
        <RecordCard icon={Car} type="Vehicle" reference="VEH-SK19 XPL" title="Silver Ford Focus · SK19 XPL" meta="2 sightings · Harbourside car park" badges={<><InfoStatusBadge status="reported" /><Badge tone="info">Source: Harbourside Retail</Badge></>} onClick={() => {}} />
        <RecordCard icon={Ban} type="Exclusion" reference="EXC-2026-0188" title="Queensgate Shopping Centre (all units)" meta="Valid 14 Nov 2026 to 13 Nov 2027 · notice served in person" badges={<><Badge tone="success">Active</Badge><ExpiryBadge label="Review 14 May" /></>} onClick={() => {}} />
        <RecordCard icon={Radar} type="Intelligence" reference="INT-EAST-0931" title="Group targeting fragrance counters" accent="info" meta="Regional briefing · expires 19 Dec" badges={<><InfoStatusBadge status="unverified" /><Badge tone="outline">Grade B2</Badge></>} onClick={() => {}} />
        <RecordCard icon={NotebookPen} type="Notebook" reference="NB-4417-0093" title="Patrol of east mall, nothing to report" meta="Finalised and signed · 13:40" badges={<><RecordStateBadge state="finalised" /><SyncBadge state="queued" /></>} />
      </div>
    </Section>
  );
}

export function NavigationSection() {
  return (
    <Section id="tabs" title="Tabs and menus" description="Line tabs for sections within a record. Segmented tabs for switching views of the same data.">
      <div className="grid gap-4 lg:grid-cols-2">
        <Specimen label="Line tabs">
          <Tabs defaultValue="details">
            <TabsList>
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="persons">Persons <Count>2</Count></TabsTrigger>
              <TabsTrigger value="evidence">Evidence <Count>5</Count></TabsTrigger>
              <TabsTrigger value="audit">Audit</TabsTrigger>
            </TabsList>
            <TabsContent value="details"><p className="text-sm text-fg-secondary">Incident details content.</p></TabsContent>
            <TabsContent value="persons"><p className="text-sm text-fg-secondary">Persons involved.</p></TabsContent>
            <TabsContent value="evidence"><p className="text-sm text-fg-secondary">Evidence items.</p></TabsContent>
            <TabsContent value="audit"><p className="text-sm text-fg-secondary">Who viewed and changed this record.</p></TabsContent>
          </Tabs>
        </Specimen>
        <Specimen label="Segmented tabs and overflow menu">
          <div className="flex items-center justify-between gap-2">
            <Tabs defaultValue="active">
              <TabsList variant="segmented">
                <TabsTrigger value="active">Active</TabsTrigger>
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="expired">Expired</TabsTrigger>
              </TabsList>
            </Tabs>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="More actions"><MoreHorizontal /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Incident</DropdownMenuLabel>
                <DropdownMenuItem><Eye /> View audit trail</DropdownMenuItem>
                <DropdownMenuItem><Link2 /> Link to record</DropdownMenuItem>
                <DropdownMenuItem><FileSignature /> Request statement</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem tone="critical"><Trash2 /> Delete draft</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </Specimen>
      </div>
    </Section>
  );
}

export function OverlaysSection() {
  const [confirm, setConfirm] = React.useState(false);
  return (
    <Section id="overlays" title="Dialogs, drawers and notifications" description="Dialogs become bottom sheets on mobile. Drawers hold record detail on desktop. Consequential actions require confirmation, and irreversible ones require typed confirmation and an audit reason.">
      <div className="grid gap-4 lg:grid-cols-2">
        <Specimen label="Overlays">
          <div className="flex flex-wrap gap-2">
            <Dialog>
              <DialogTrigger asChild><Button variant="secondary">Open dialog</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Finalise notebook entry?</DialogTitle>
                  <DialogDescription>Once finalised, this entry is locked. Any later correction will be recorded as a separate amendment with your name and the time.</DialogDescription>
                </DialogHeader>
                <div className="rounded-md bg-surface-sunken p-3 text-sm"><Ref>NB-4417-0094</Ref> · Patrol of car park level 2</div>
                <DialogFooter>
                  <DialogClose asChild><Button variant="secondary">Keep as draft</Button></DialogClose>
                  <DialogClose asChild><Button onClick={() => toast({ tone: "success", title: "Entry finalised and signed", description: "NB-4417-0094 is now locked." })}>Finalise and sign</Button></DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Drawer>
              <DrawerTrigger asChild><Button variant="secondary">Open record drawer</Button></DrawerTrigger>
              <DrawerContent title="INC-QGT-2026-04821" description="Theft · Unit 14, Boots">
                <div className="grid gap-3 p-5 text-sm">
                  <div className="flex gap-2"><PriorityBadge priority="urgent" /><RecordStateBadge state="in-review" /></div>
                  <p className="text-fg-secondary">Male entered Boots at 14:05, selected four fragrance gift sets and left without payment via the east mall exit. Detained by officers outside Unit 16.</p>
                </div>
              </DrawerContent>
            </Drawer>
            <Drawer>
              <DrawerTrigger asChild><Button variant="secondary">Open bottom sheet</Button></DrawerTrigger>
              <DrawerContent side="bottom" title="Create">
                <div className="grid grid-cols-3 gap-2 p-4">
                  {["Incident", "Notebook", "Sighting", "Statement", "Evidence", "Task"].map((x) => <Button key={x} variant="secondary" size="lg">{x}</Button>)}
                </div>
              </DrawerContent>
            </Drawer>
            <Button variant="critical-outline" onClick={() => setConfirm(true)}>Cancel exclusion</Button>
          </div>
          <ConfirmDialog open={confirm} onOpenChange={setConfirm} title="Cancel exclusion EXC-2026-0188?" description="The person will no longer be excluded from Queensgate Shopping Centre. The record and its history are kept." confirmLabel="Cancel exclusion" destructive typeToConfirm="EXC-2026-0188" requireReason onConfirm={() => toast({ tone: "success", title: "Exclusion cancelled", description: "Reason recorded in the audit log." })} />
        </Specimen>
        <Specimen label="Notifications">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => toast({ title: "New briefing", description: "Regional briefing: fragrance thefts, east region." })}>Info</Button>
            <Button variant="secondary" onClick={() => toast({ tone: "success", title: "Synced", description: "3 records sent to Opero." })}>Success</Button>
            <Button variant="secondary" onClick={() => toast({ tone: "warning", title: "2 items waiting to sync", description: "They are saved on this device.", action: { label: "View queue", onClick: () => {} } })}>Warning</Button>
            <Button variant="secondary" onClick={() => toast({ tone: "critical", title: "Assistance requested · Unit 9", description: "Callum Fraser needs urgent assistance. Acknowledge in Command." })}>Critical</Button>
          </div>
          <p className="mt-3 text-xs text-fg-muted">Critical notifications stay on screen until dismissed. Others clear after five seconds.</p>
        </Specimen>
      </div>
    </Section>
  );
}
