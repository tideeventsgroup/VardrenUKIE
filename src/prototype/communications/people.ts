"use client";
import * as React from "react";
import { services } from "@/services";

export type Person = { id: string; name: string };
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
