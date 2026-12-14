"use client";
import * as React from "react";
import { Check, ChevronLeft, ChevronRight, CircleAlert, EyeOff, FileLock2, Info, Save, Send, Lock, Mic, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileUpload } from "@/components/patterns/file-upload";
import type { FormField, FormSection, FormTemplate, Condition } from "@/config/forms/schema";
import { SignaturePad, BodyDiagram, SiteDiagram, Checklist } from "./widgets";
import { RecordLinkField } from "./record-picker";
import { useVardren, D, nextRef } from "../store";
import { toast } from "@/components/ui/toast";
import { dataSource } from "@/services";

type Values = Record<string, unknown>;

const localInput = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

function prefillValue(f: FormField, ctx: { site: string; officer: string; location: string; incident?: string }) {
  switch (f.prefill) {
    case "now": return f.type === "time" ? localInput().slice(11, 16) : localInput();
    case "site": return ctx.site;
    case "officer": return ctx.officer;
    case "location": return ctx.location;
    case "incident": return ctx.incident ? [{ ref: ctx.incident, type: "Incident", title: "Linked from incident" }] : [];
    default: return undefined;
  }
}

export function initialValues(t: FormTemplate, ctx: Parameters<typeof prefillValue>[1]): Values {
  const v: Values = {};
  for (const s of t.sections) for (const f of s.fields) {
    const p = prefillValue(f, ctx);
    if (p !== undefined) v[f.id] = p;
    if (f.type === "repeat") v[f.id] = [{}];
  }
  return v;
}

export function visible(c: Condition | undefined, v: Values) {
  if (!c) return true;
  const x = v[c.field];
  if (c.truthy) return Boolean(x);
  if (c.in) return c.in.includes(String(x));
  return x === c.equals;
}

function empty(x: unknown) {
  return x === undefined || x === null || x === "" || x === false || (Array.isArray(x) && x.length === 0);
}

export function sectionErrors(s: FormSection, v: Values, can: (c?: never) => boolean): string[] {
  return s.fields.filter((f) => f.required && visible(f.showIf, v) && can(f.requires as never) && empty(v[f.id])).map((f) => f.id);
}

/** Universal smart-form renderer: conditional logic, repeats, calculated fields, signatures, diagrams, role-restricted fields. */
export function FormRenderer({
  template, incidentRef, onDone, compact, draftReference,
}: { template: FormTemplate; incidentRef?: string; draftReference?: string; onDone?: (ref: string, state: "submitted" | "queued") => void; compact?: boolean }) {
  const s = useVardren();
  const ctx = { site: s.site.name, officer: `${D.me.name} · ${D.me.collar}`, location: s.site.zones[0], incident: incidentRef };
  const draft = s.submissions.find((item) => item.ref === draftReference && item.templateId === template.id && item.state === "draft");
  const submitted = React.useRef(false);
  const [draftRef] = React.useState(() => draft?.ref ?? nextRef(`${template.id.slice(0, 3).toUpperCase()}-${s.site.code}`));
  const setSubmissions = s.setSubmissions;
  const flushWrites = s.flushWrites;
  const [values, setValues] = React.useState<Values>(() => draft?.values ?? initialValues(template, ctx));
  const [step, setStep] = React.useState(0);
  const [touched, setTouched] = React.useState<Set<number>>(new Set());
  const [saving, setSaving] = React.useState(false);
  const [savedAt, setSavedAt] = React.useState<string | null>(null);
  const sections = template.sections.filter((sec) => visible(sec.showIf, values));
  const sec = sections[step];
  const canCap = s.can as (c?: never) => boolean;
  const errs = sectionErrors(sec, values, canCap);
  const set = (id: string, x: unknown) => setValues((v) => ({ ...v, [id]: x }));

  // Show a saved timestamp only after the draft has been acknowledged.
  React.useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      if (submitted.current) return;
      if (dataSource === "mock") { setSavedAt(new Date().toLocaleTimeString("en-GB")); return; }
      setSubmissions((items) => [{ id: draftRef, ref: draftRef, templateId: template.id, title: template.name, at: new Date().toISOString(), values, state: "draft", incidentRef }, ...items.filter((item) => item.ref !== draftRef)]);
      void flushWrites().then(() => { if (current) setSavedAt(new Date().toLocaleTimeString("en-GB")); }).catch(() => { if (current) setSavedAt(null); });
    }, 800);
    return () => { current = false; clearTimeout(timer); };
  }, [values, draftRef, template.id, template.name, incidentRef, setSubmissions, flushWrites]);

  const next = () => {
    setTouched((t) => new Set(t).add(step));
    if (errs.length) { toast({ tone: "warning", title: "Some required fields are missing", description: "Complete the highlighted fields to continue." }); return; }
    if (step < sections.length - 1) setStep(step + 1);
    else {
      const firstInvalid = sections.findIndex((section) => sectionErrors(section, values, canCap).length > 0);
      if(firstInvalid >= 0){setTouched((items) => new Set(items).add(firstInvalid));setStep(firstInvalid);toast({tone:"warning",title:"Some required fields are missing",description:"Complete the highlighted fields before submitting."});return;}
      submit();
    }
  };
  const submit = async () => {
    if (saving) return;
    setSaving(true);
    try {
    submitted.current = true;
    const ref = draftRef;
    const state = s.online ? "submitted" : "queued";
    s.setSubmissions((xs) => [{ id: ref, ref, templateId: template.id, title: template.name, at: new Date().toISOString(), values, state, incidentRef }, ...xs.filter((item) => item.ref !== ref)]);
    s.log("Created", ref);
    await s.commit(ref, template.name);
    onDone?.(ref, state);
    } catch (error) { submitted.current = false; toast({ tone: "critical", title: "Form not submitted", description: error instanceof Error ? error.message : "Retry sync before leaving this session." }); }
    finally { setSaving(false); }
  };

  return (
    <div className="grid min-w-0 gap-4 [&>*]:min-w-0">
      {/* Progress */}
      <div className="grid gap-2">
        <div className="flex items-center justify-between text-xs text-fg-muted">
          <span>Section {step + 1} of {sections.length}</span>
          <span className="inline-flex items-center gap-1"><Save className="size-3" /> {savedAt ? `Draft saved ${savedAt}` : "Draft"}</span>
        </div>
        <div className="flex gap-1" aria-hidden>
          {sections.map((x, i) => <span key={x.id} className={cn("h-1 flex-1 rounded-full", i < step ? "bg-success" : i === step ? "bg-primary" : "bg-neutral-subtle")} />)}
        </div>
        {!compact && (
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
            {sections.map((x, i) => (
              <button key={x.id} onClick={() => setStep(i)} className={cn("inline-flex shrink-0 items-center gap-1 rounded-sm px-2 py-1 text-xs", i === step ? "bg-primary-subtle font-medium text-primary-subtle-foreground" : "text-fg-muted hover:bg-surface-hover")}>
                {sectionErrors(x, values, canCap).length === 0 ? (x.fields.some((ff) => ff.required) ? <Check className="size-3 text-success-text" /> : <span className="size-2 rounded-full bg-neutral-subtle ring-1 ring-border-strong" title="Nothing mandatory" />) : <span className="size-2 rounded-full bg-warning" title="Mandatory information missing" />}
                {x.confidential && <FileLock2 className="size-3" />}{x.title}
              </button>
            ))}
          </div>
        )}
      </div>

      {!compact && <p className="-mt-2 flex flex-wrap gap-x-3 gap-y-1 text-2xs text-fg-muted"><span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-warning-subtle ring-2 ring-warning/60" /> Mandatory, not complete</span><span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm ring-2 ring-critical/70" /> Not valid</span><span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-neutral-subtle ring-1 ring-border-strong" /> Section not required</span></p>}
      <section aria-labelledby="sec-title" className="grid gap-4">
        <div className="flex items-center gap-2">
          <h2 id="sec-title" className="text-lg font-semibold">{sec.title}</h2>
          {sec.confidential && <Badge tone="outline"><FileLock2 /> Confidential section</Badge>}
        </div>
        {sec.description && <p className="-mt-2 text-sm text-fg-secondary">{sec.description}</p>}
        {sec.fields.map((f) => (
          <FieldRenderer key={f.id} f={f} values={values} set={set} showError={touched.has(step)} />
        ))}
      </section>

      <div className="sticky bottom-0 flex gap-2 border-t border-border bg-surface/95 py-3 backdrop-blur">
        <Button variant="secondary" size="lg" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0} aria-label="Previous section"><ChevronLeft /></Button>
        <Button size="lg" className="min-w-0 flex-1" loading={saving} onClick={next}>
          {step < sections.length - 1 ? <>Continue <ChevronRight /></> : <><Send /> {s.online ? "Submit" : "Save and queue for sync"}</>}
        </Button>
      </div>
    </div>
  );
}

function FieldRenderer({ f, values, set, showError, prefix = "" }: { f: FormField; values: Values; set: (id: string, v: unknown) => void; showError: boolean; prefix?: string }) {
  const s = useVardren();
  if (!visible(f.showIf, values)) return null;
  if (f.requires && !s.can(f.requires)) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-dashed border-border-strong px-3 py-2 text-xs text-fg-muted">
        <EyeOff className="size-3.5" /> {f.label} is recorded by authorised clinical staff only.
      </div>
    );
  }
  const id = `${prefix}${f.id}`;
  const v = values[f.id];
  const err = showError && f.required && empty(v) ? "This field is required" : undefined;
  // Pronto-style field states: yellow = mandatory and not complete, red = invalid, white = optional or done.
  const pending = f.required && empty(v) && !err;
  const wrap = (child: React.ReactNode) => <Field label={f.label + (f.unit ? ` (${f.unit})` : "")} htmlFor={id} required={f.required} hint={f.hint} error={err}><div data-state={err ? "invalid" : pending ? "mandatory" : "ok"} className={cn("rounded-md", pending && "bg-warning-subtle/50 ring-2 ring-warning/60", err && "ring-2 ring-critical/70")}>{child}</div></Field>;

  switch (f.type) {
    case "info":
      return <div role="note" className="flex gap-2 rounded-md border border-warning/40 bg-warning-subtle p-3 text-sm text-warning-subtle-foreground"><Info className="mt-0.5 size-4 shrink-0" /><span><strong>{f.label}.</strong> {f.hint}</span></div>;
    case "text": case "location":
      return wrap(<Input id={id} value={(v as string) ?? ""} placeholder={f.placeholder} onChange={(e) => set(f.id, e.target.value)} aria-invalid={!!err} />);
    case "number":
      return wrap(<Input id={id} type="number" inputMode="decimal" min={f.min} max={f.max} className="font-mono" value={(v as string) ?? ""} onChange={(e) => set(f.id, e.target.value)} aria-invalid={!!err} />);
    case "datetime":
      return wrap(<Input id={id} type="datetime-local" className="font-mono" value={(v as string) ?? ""} onChange={(e) => set(f.id, e.target.value)} aria-invalid={!!err} />);
    case "date":
      return wrap(<Input id={id} type="date" className="font-mono" value={(v as string) ?? ""} onChange={(e) => set(f.id, e.target.value)} />);
    case "time":
      return wrap(<Input id={id} type="time" className="font-mono" value={(v as string) ?? ""} onChange={(e) => set(f.id, e.target.value)} />);
    case "textarea":
      return wrap(
        <div className="relative">
          <Textarea id={id} value={(v as string) ?? ""} placeholder={f.placeholder} onChange={(e) => set(f.id, e.target.value)} aria-invalid={!!err} className="pr-12" />
          <DictateButton onText={(t) => set(f.id, `${(v as string) ?? ""}${(v as string) ? " " : ""}${t}`)} />
        </div>,
      );
    case "select":
      return wrap(
        <Select value={(v as string) ?? ""} onValueChange={(x) => set(f.id, x)}>
          <SelectTrigger id={id} aria-invalid={!!err}><SelectValue placeholder="Select" /></SelectTrigger>
          <SelectContent>{f.options!.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
        </Select>,
      );
    case "radio":
      return wrap(
        <div role="radiogroup" id={id} className="grid gap-1.5 sm:grid-cols-2">
          {f.options!.map((o) => (
            <button key={o} type="button" role="radio" aria-checked={v === o} onClick={() => set(f.id, o)}
              className={cn("flex min-h-11 items-center gap-2.5 rounded-md border px-3 text-left text-sm", v === o ? "border-primary bg-primary-subtle text-primary-subtle-foreground" : "border-border bg-surface hover:border-border-strong")}>
              <span className={cn("grid size-4 shrink-0 place-items-center rounded-full border", v === o ? "border-primary" : "border-border-strong")}>{v === o && <span className="size-2 rounded-full bg-primary" />}</span>{o}
            </button>
          ))}
        </div>,
      );
    case "multiselect": {
      const arr = (v as string[]) ?? [];
      return wrap(
        <div className="flex flex-wrap gap-1.5">
          {f.options!.map((o) => {
            const on = arr.includes(o);
            return <button key={o} type="button" aria-pressed={on} onClick={() => set(f.id, on ? arr.filter((x) => x !== o) : [...arr, o])} className={cn("min-h-10 rounded-md border px-3 text-sm", on ? "border-primary bg-primary-subtle text-primary-subtle-foreground" : "border-border bg-surface")}>{on && "✓ "}{o}</button>;
          })}
        </div>,
      );
    }
    case "toggle":
      return (
        <label className={cn("flex items-start justify-between gap-3 rounded-md border bg-surface p-3", err ? "border-critical" : "border-border")}>
          <span className="text-sm"><span className="font-medium">{f.label}</span>{f.required && <span className="text-critical-text"> *</span>}{f.hint && <span className="mt-0.5 block text-xs text-fg-muted">{f.hint}</span>}</span>
          <Switch checked={Boolean(v)} onCheckedChange={(x) => set(f.id, x)} aria-label={f.label} />
        </label>
      );
    case "checklist":
      return wrap(<Checklist options={f.options!} value={(v as string[]) ?? []} onChange={(x) => set(f.id, x)} />);
    case "signature":
      return wrap(<SignaturePad value={v as never} onChange={(x) => set(f.id, x)} signer={`${D.me.name} (${D.me.collar})`} />);
    case "attachment":
      return wrap(<FileUpload />);
    case "record-link":
      return wrap(<RecordLinkField value={(v as never[]) ?? []} onChange={(x) => set(f.id, x)} />);
    case "body-diagram":
      return wrap(<BodyDiagram value={(v as never[]) ?? []} onChange={(x) => set(f.id, x)} />);
    case "site-diagram":
      return wrap(<SiteDiagram zones={s.site.zones} value={v as never} onChange={(x) => set(f.id, x)} />);
    case "calculated": {
      const total = (f.sumOf ?? []).reduce((a, k) => a + (Number(values[k]) || 0), 0);
      return wrap(<div className="flex h-11 items-center rounded-md border border-border bg-surface-sunken px-3 font-mono text-md tabular">{total || "—"}</div>);
    }
    case "repeat": {
      const rows = (v as Values[]) ?? [{}];
      return (
        <fieldset className="grid gap-3">
          <legend className="mb-2 text-sm font-medium">{f.label}</legend>
          {rows.map((row, i) => (
            <div key={i} className="grid gap-3 rounded-lg border border-border bg-surface-sunken p-3">
              <div className="flex items-center justify-between">
                <span className="text-2xs font-semibold uppercase tracking-wide text-fg-muted">{f.label} {i + 1}</span>
                {rows.length > 1 && <button type="button" aria-label={`Remove ${f.label} ${i + 1}`} onClick={() => set(f.id, rows.filter((_, j) => j !== i))} className="grid size-8 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover"><Trash2 className="size-4" /></button>}
              </div>
              {f.fields!.map((c) => (
                <FieldRenderer key={c.id} f={c} prefix={`${f.id}-${i}-`} values={row} showError={false}
                  set={(cid, x) => set(f.id, rows.map((r, j) => (j === i ? { ...r, [cid]: x } : r)))} />
              ))}
            </div>
          ))}
          <Button type="button" variant="subtle" size="sm" className="justify-self-start" onClick={() => set(f.id, [...rows, f.fields!.some((c) => c.prefill === "now") ? { time: localInput().slice(11, 16) } : {}])}><Plus /> Add {f.label.toLowerCase()}</Button>
        </fieldset>
      );
    }
    default:
      return null;
  }
}

/** Simulated dictation (prototype): inserts a sample phrase after a short "listening" state. */
export function DictateButton({ onText }: { onText: (t: string) => void }) {
  const [on, setOn] = React.useState(false);
  return (
    <button type="button" aria-label={on ? "Listening" : "Dictate"} aria-pressed={on}
      onClick={() => {
        if (dataSource === "api") { toast({ tone: "info", title: "Use device dictation", description: "Use your device keyboard microphone to dictate into this field." }); return; }
        setOn(true); setTimeout(() => { onText("Subject was calm and compliant throughout."); setOn(false); }, 1500);
      }}
      className={cn("absolute bottom-2 right-2 grid size-9 place-items-center rounded-md", on ? "bg-critical-subtle text-critical-text" : "text-fg-muted hover:bg-surface-hover")}>
      <Mic className={cn("size-4", on && "animate-pulse")} />
    </button>
  );
}

export function ReadOnlyBanner({ text }: { text: string }) {
  return <div className="flex items-center gap-2 rounded-md bg-neutral-subtle px-3 py-2 text-sm text-neutral-subtle-foreground"><Lock className="size-4" />{text}</div>;
}
export { CircleAlert };
