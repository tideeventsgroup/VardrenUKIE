"use client";
import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SearchField } from "@/components/ui/search-field";
import { D } from "../store";
import type { Person } from "./people";

const select = "h-10 rounded-md border border-border-strong bg-surface px-2 text-sm";

/** Choose people to mention by name, filtered by role and site. Several people can be picked at once. */
export function MentionPicker({ people, onClose, onPick }: { people: Person[]; onClose: () => void; onPick: (people: Person[]) => void }) {
  const [query, setQuery] = React.useState("");
  const [role, setRole] = React.useState("");
  const [site, setSite] = React.useState("");
  const [chosen, setChosen] = React.useState<Person[]>([]);
  const roles = React.useMemo(() => [...new Set(people.map((person) => person.role).filter((item): item is string => Boolean(item)))].sort(), [people]);
  const sites = React.useMemo(() => {
    const ids = new Set(people.flatMap((person) => person.siteIds ?? []));
    return D.sites.filter((item) => ids.has(item.id));
  }, [people]);
  const siteNames = (person: Person) => (person.siteIds ?? []).map((id) => D.sites.find((item) => item.id === id)?.name).filter(Boolean) as string[];
  const needle = query.trim().toLowerCase();
  const shown = people.filter((person) => (!needle || person.name.toLowerCase().includes(needle)) && (!role || person.role === role) && (!site || (person.siteIds ?? []).includes(site)));
  const toggle = (person: Person) => setChosen((list) => (list.some((item) => item.id === person.id) ? list.filter((item) => item.id !== person.id) : [...list, person]));
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>Mention people</DialogTitle><DialogDescription>Search by name, or narrow the list by role and site. People you mention are notified.</DialogDescription></DialogHeader>
        <SearchField value={query} onValueChange={setQuery} placeholder="Search by name" aria-label="Search people" />
        <div className="grid grid-cols-2 gap-2">
          <select value={role} onChange={(event) => setRole(event.target.value)} aria-label="Filter by role" className={select}><option value="">All roles</option>{roles.map((item) => <option key={item}>{item}</option>)}</select>
          <select value={site} onChange={(event) => setSite(event.target.value)} aria-label="Filter by site" className={select}><option value="">All sites</option>{sites.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        </div>
        <ul role="listbox" aria-multiselectable="true" aria-label="People" className="max-h-72 overflow-y-auto rounded-lg border border-border">
          {shown.length === 0 && <li className="p-4 text-center text-sm text-fg-muted">Nobody matches.</li>}
          {shown.map((person) => {
            const on = chosen.some((item) => item.id === person.id);
            return (
              <li key={person.id} role="option" aria-selected={on}>
                <button type="button" onClick={() => toggle(person)} className={cn("flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-surface-hover", on && "bg-primary-subtle")}>
                  <Avatar name={person.name} size={32} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{person.name}</span><span className="block truncate text-xs text-fg-muted">{[person.role, siteNames(person).join(", ")].filter(Boolean).join(" · ") || "No role or site recorded"}</span></span>
                  {on && <Check className="size-4 text-primary" aria-label="Selected" />}
                </button>
              </li>
            );
          })}
        </ul>
        <DialogFooter><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={chosen.length === 0} onClick={() => onPick(chosen)}>Mention {chosen.length || ""}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
