"use client";
import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SearchField } from "@/components/ui/search-field";
import { D } from "../store";
import type { Person } from "./types";

const select = "h-10 rounded-md border border-border-strong bg-surface px-2 text-sm";

/** Pick people by name, role or site. Used for mentions, new groups and new direct messages. */
export function PeopleDialog({ title, description, people, max, minimum = 1, confirm, withName, busy, onClose, onDone }: {
  title: string; description: string; people: Person[]; max: number; minimum?: number; confirm: string; withName?: boolean; busy?: boolean; onClose: () => void; onDone: (chosen: Person[], name: string) => void;
}) {
  const [query, setQuery] = React.useState("");
  const [role, setRole] = React.useState("");
  const [site, setSite] = React.useState("");
  const [name, setName] = React.useState("");
  const [chosen, setChosen] = React.useState<Person[]>([]);
  const roles = React.useMemo(() => [...new Set(people.map((person) => person.role))].sort(), [people]);
  const sites = React.useMemo(() => { const ids = new Set(people.flatMap((person) => person.siteIds)); return D.sites.filter((item) => ids.has(item.id)); }, [people]);
  const needle = query.trim().toLowerCase();
  const shown = people.filter((person) => (!needle || person.name.toLowerCase().includes(needle)) && (!role || person.role === role) && (!site || person.siteIds.includes(site)));
  const toggle = (person: Person) => setChosen((list) => (list.some((item) => item.id === person.id) ? list.filter((item) => item.id !== person.id) : list.length >= max ? list : [...list, person]));
  const ready = chosen.length >= minimum && (!withName || name.trim().length >= 2);
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
        {withName && <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Group name" aria-label="Group name" maxLength={120} />}
        <SearchField value={query} onValueChange={setQuery} placeholder="Search by name" aria-label="Search people" />
        <div className="grid grid-cols-2 gap-2">
          <select value={role} onChange={(event) => setRole(event.target.value)} aria-label="Filter by role" className={select}><option value="">All roles</option>{roles.map((item) => <option key={item} value={item}>{item}</option>)}</select>
          <select value={site} onChange={(event) => setSite(event.target.value)} aria-label="Filter by site" className={select}><option value="">All sites</option>{sites.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        </div>
        <ul role="listbox" aria-multiselectable={max > 1} aria-label="People" className="max-h-72 overflow-y-auto rounded-lg border border-border">
          {shown.length === 0 && <li className="p-4 text-center text-sm text-fg-muted">Nobody matches.</li>}
          {shown.map((person) => {
            const on = chosen.some((item) => item.id === person.id);
            return (
              <li key={person.id} role="option" aria-selected={on}>
                <button onClick={() => (max === 1 ? onDone([person], "") : toggle(person))} className={cn("flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left hover:bg-surface-hover", on && "bg-primary-subtle/50")}>
                  <Avatar name={person.name} size={36} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-fg">{person.name}</span><span className="block truncate text-xs text-fg-muted">{person.role}{person.siteIds.length ? " · " + person.siteIds.map((id) => D.sites.find((item) => item.id === id)?.name).filter(Boolean).join(", ") : ""}</span></span>
                  {on && <Check size={18} className="text-primary" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
        {max > 1 && <DialogFooter><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={!ready || busy} onClick={() => onDone(chosen, name.trim())}>{confirm}{chosen.length ? ` (${chosen.length})` : ""}</Button></DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}

export const MentionDialog = ({ people, onClose, onPick }: { people: Person[]; onClose: () => void; onPick: (people: Person[]) => void }) =>
  <PeopleDialog title="Mention people" description="Search by name, or narrow the list by role and site. People you mention are notified." people={people} max={30} confirm="Mention" onClose={onClose} onDone={(chosen) => onPick(chosen)} />;

/** One place to write an emergency alert or a broadcast. Alerts go to everyone who can read the channel, at critical priority. */
export function SendDialog({ mode, channels, busy, onClose, onSend }: { mode: "alert" | "broadcast"; channels: { id: string; name: string }[]; busy?: boolean; onClose: () => void; onSend: (channelId: string, body: string) => void }) {
  const [channelId, setChannelId] = React.useState(channels[0]?.id ?? "");
  const [body, setBody] = React.useState("");
  const alert = mode === "alert";
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{alert ? "Raise an emergency alert" : "Send a broadcast"}</DialogTitle><DialogDescription>{alert ? "Everyone in the channel is notified straight away at critical priority. It stays on the record and cannot be withdrawn." : "Everyone in the channel is notified at urgent priority."}</DialogDescription></DialogHeader>
        <label className="grid gap-1 text-sm font-medium text-fg">To<select value={channelId} onChange={(event) => setChannelId(event.target.value)} className={select + " h-11"}>{channels.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="grid gap-1 text-sm font-medium text-fg">Message<textarea value={body} onChange={(event) => setBody(event.target.value)} rows={4} maxLength={2000} className="w-full rounded-md border border-border-strong bg-surface p-2 text-sm" placeholder={alert ? "Where you are and what is happening" : "What everyone needs to know"} /></label>
        <DialogFooter><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={alert ? "critical" : "primary"} disabled={!body.trim() || !channelId || busy} onClick={() => onSend(channelId, body.trim())}>{alert ? "Send alert" : "Send broadcast"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
