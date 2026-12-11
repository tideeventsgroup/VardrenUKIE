export function collectionKey(record: unknown): string {
  if (record && typeof record === "object") {
    const item = record as Record<string, unknown>;
    if (typeof item.ref === "string" && typeof item.recordRef === "string") return `${item.recordRef}:${item.ref}`;
    const id = item.ref ?? item.id ?? item.reference;
    if (typeof id === "string" || typeof id === "number") return String(id);
    const compound = [item.at, item.record, item.action].filter((value) => typeof value === "string").join(":");
    if (compound) return compound;
  }
  return JSON.stringify(record);
}

const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Replay only local edits, keeping unrelated server edits and surfacing conflicting versions. */
export function mergePending<T>(previous: T[], next: T[], remote: T[]) {
  const base = new Map(previous.map((item) => [collectionKey(item), item]));
  const local = new Map(next.map((item) => [collectionKey(item), item]));
  const server = new Map(remote.map((item) => [collectionKey(item), item]));
  const merged = new Map(server);
  const conflicts: string[] = [];
  for (const id of new Set([...base.keys(), ...local.keys()])) {
    if (equal(base.get(id), local.get(id))) continue;
    if (!equal(server.get(id), base.get(id)) && !equal(server.get(id), local.get(id))) {
      conflicts.push(id);
      continue;
    }
    if (local.has(id)) merged.set(id, local.get(id)!);
    else merged.delete(id);
  }
  return { records: [...merged.values()], conflicts };
}
