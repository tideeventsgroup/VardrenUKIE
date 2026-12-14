"use client";
import * as React from "react";
import { Link2, X } from "lucide-react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { SearchField } from "@/components/ui/search-field";
import { Ref } from "@/components/ui/ref";
import { Button } from "@/components/ui/button";
import { useVardren } from "../store";

export type RecordRef = { ref: string; type: string; title: string };

export function useAllRecords(): RecordRef[] {
  const s = useVardren();
  return [
    ...s.incidents.map((i) => ({ ref: i.ref, type: "Incident", title: i.title })),
    ...s.notebook.map((n) => ({ ref: n.ref, type: "Notebook", title: n.text.slice(0, 60) })),
    ...(s.can("records.persons") ? s.records.filter((record) => !record.mergedInto).map((record) => ({ ref: record.ref, type: record.kind.charAt(0).toUpperCase() + record.kind.slice(1), title: record.title })) : []),
    ...(s.can("evidence") ? s.evidence.map((e) => ({ ref: e.ref, type: "Evidence", title: e.title })) : []),
    ...s.submissions.map((x) => ({ ref: x.ref, type: "Form", title: x.title })),
  ];
}

export function RecordLinkField({ value, onChange }: { value: RecordRef[]; onChange: (v: RecordRef[]) => void }) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const all = useAllRecords();
  const res = all.filter((r) => `${r.ref} ${r.title} ${r.type}`.toLowerCase().includes(q.toLowerCase())).slice(0, 30);
  return (
    <div className="grid gap-2">
      {value.map((r) => (
        <div key={r.ref} className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm">
          <Link2 className="size-4 text-fg-muted" />
          <span className="text-2xs font-semibold uppercase text-fg-muted">{r.type}</span>
          <Ref>{r.ref}</Ref>
          <span className="truncate text-fg-secondary">{r.title}</span>
          <button aria-label={`Unlink ${r.ref}`} className="ml-auto grid size-8 place-items-center rounded-sm hover:bg-surface-hover" onClick={() => onChange(value.filter((x) => x.ref !== r.ref))}><X className="size-4" /></button>
        </div>
      ))}
      <Button type="button" variant="secondary" size="sm" className="justify-self-start" onClick={() => setOpen(true)}><Link2 /> Link a record</Button>
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent side="bottom" title="Link a record" description="Only records you are authorised to see are listed.">
          <div className="grid gap-3 p-4">
            <SearchField value={q} onValueChange={setQ} placeholder="Reference, name or keyword" aria-label="Search records to link" autoFocus />
            <ul className="grid gap-1">
              {!res.length && <li className="py-3 text-sm text-fg-muted">No matching records found.</li>}
              {res.map((r) => (
                <li key={r.ref}>
                  <button className="flex w-full items-center gap-2 rounded-md px-2 py-2.5 text-left text-sm hover:bg-surface-hover" onClick={() => { if (!value.some((x) => x.ref === r.ref)) onChange([...value, r]); setOpen(false); }}>
                    <span className="w-20 shrink-0 text-2xs font-semibold uppercase text-fg-muted">{r.type}</span>
                    <Ref className="shrink-0">{r.ref}</Ref>
                    <span className="truncate text-fg-secondary">{r.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
