"use client";
import * as React from "react";
import { Field } from "@/components/ui/field";
import { Input, Textarea, inputBase } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Field as FieldDef } from "@/config/suite/types";
import type { EmployeeLite } from "./client";

const selectClass = cn(inputBase, "h-11 sm:h-10");

export function FieldInput({ field, value, onChange, employees, sites, error }: { field: FieldDef; value: unknown; onChange: (value: unknown) => void; employees: EmployeeLite[]; sites: { id: string; name: string }[]; error?: string }) {
  const id = `f-${field.key}`;
  const text = typeof value === "string" || typeof value === "number" ? String(value) : "";
  let control: React.ReactNode;
  switch (field.type) {
    case "longtext": control = <Textarea id={id} value={text} onChange={(event) => onChange(event.target.value)} maxLength={field.max ?? 8000} />; break;
    case "number": case "money": control = <Input id={id} type="number" inputMode="decimal" min={0} step={field.type === "money" ? "0.01" : "any"} value={text} onChange={(event) => onChange(event.target.value === "" ? null : Number(event.target.value))} />; break;
    case "date": control = <Input id={id} type="date" value={text} onChange={(event) => onChange(event.target.value || null)} />; break;
    case "datetime": control = <Input id={id} type="datetime-local" value={text ? text.slice(0, 16) : ""} onChange={(event) => onChange(event.target.value ? new Date(event.target.value).toISOString() : null)} />; break;
    case "time": control = <Input id={id} type="time" value={text} onChange={(event) => onChange(event.target.value || null)} />; break;
    case "email": control = <Input id={id} type="email" value={text} onChange={(event) => onChange(event.target.value)} />; break;
    case "phone": control = <Input id={id} type="tel" value={text} onChange={(event) => onChange(event.target.value)} />; break;
    case "boolean": control = <label className="flex h-10 items-center gap-2 text-sm"><input id={id} type="checkbox" className="size-4" checked={value === true} onChange={(event) => onChange(event.target.checked)} /> Yes</label>; break;
    case "select": control = <select id={id} className={selectClass} value={text} onChange={(event) => onChange(event.target.value || null)}><option value="">Choose…</option>{field.options?.map((option) => <option key={option} value={option}>{option}</option>)}</select>; break;
    case "multiselect": {
      const chosen = Array.isArray(value) ? (value as string[]) : [];
      control = <div className="flex flex-wrap gap-1.5">{field.options?.map((option) => { const on = chosen.includes(option); return <button key={option} type="button" aria-pressed={on} onClick={() => onChange(on ? chosen.filter((item) => item !== option) : [...chosen, option])} className={cn("rounded-md border px-2.5 py-1 text-sm", on ? "border-primary bg-primary-subtle text-primary-subtle-foreground" : "border-border-strong text-fg-secondary hover:bg-surface-hover")}>{option}</button>; })}</div>;
      break;
    }
    case "employee": control = <select id={id} className={selectClass} value={text} onChange={(event) => onChange(event.target.value || null)}><option value="">Choose a person…</option>{employees.map((person) => <option key={person.id} value={person.id}>{person.name} ({person.number})</option>)}</select>; break;
    case "site": control = <select id={id} className={selectClass} value={text} onChange={(event) => onChange(event.target.value || null)}><option value="">Choose a site…</option>{sites.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}</select>; break;
    default: control = <Input id={id} value={text} onChange={(event) => onChange(event.target.value)} maxLength={field.max ?? 300} />;
  }
  return <Field label={field.label} htmlFor={id} required={field.required} hint={field.hint} error={error}>{control}</Field>;
}

export function formatValue(field: FieldDef, value: unknown, employees: EmployeeLite[] = []): string {
  if (value === null || value === undefined || value === "") return "—";
  switch (field.type) {
    case "boolean": return value ? "Yes" : "No";
    case "multiselect": return Array.isArray(value) && value.length ? value.join(", ") : "—";
    case "money": return `£${Number(value).toFixed(2)}`;
    case "date": return new Date(`${String(value)}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    case "datetime": return new Date(String(value)).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    case "employee": return employees.find((person) => person.id === value)?.name ?? "Unknown";
    default: return String(value);
  }
}
