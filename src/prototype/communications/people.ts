"use client";
import * as React from "react";
import { services } from "@/services";
import { D } from "../store";

export type Person = { id: string; name: string; role?: string; siteIds?: string[] };
let cache: Person[] | null = null;
let inflight: Promise<Person[]> | null = null;

/** Colleagues in the organisation, fetched once and shared by mentions and the members list. */
export function usePeople(): Person[] {
  const [people, setPeople] = React.useState<Person[]>(cache ?? []);
  React.useEffect(() => {
    if (cache) return;
    let active = true;
    inflight ??= services.communications.people().then((items) => { cache = items; return items; }).finally(() => { inflight = null; });
    void inflight.then((items) => { if (active) setPeople(items); }).catch(() => { /* names fall back to people already in the chat */ });
    return () => { active = false; };
  }, []);
  return people;
}

const accountId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Acknowledgements are keyed by account id. This turns a key into a name; older records that stored a name pass through. */
export function nameOfKey(key: string): string {
  if (key === D.me.id) return D.me.name;
  const person = cache?.find((item) => item.id === key);
  if (person) return person.name;
  return accountId.test(key) ? "Colleague" : key;
}

/** Who must confirm a check-in or broadcast: everyone in a private group. Open channels have no fixed list. */
export function expectedNames(channel: { participantIds?: string[] }, _people?: Person[], _me?: { id: string; name: string }): string[] | undefined {
  return channel.participantIds;
}
