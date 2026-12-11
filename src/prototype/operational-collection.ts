"use client";
import * as React from "react";
import { services, dataSource } from "@/services";
import { toast } from "@/components/ui/toast";
import { readPending, savePending, removePending } from "@/lib/offline-outbox";
import { collectionKey, mergePending } from "@/lib/collection-merge";
import { canApplySnapshot } from "@/lib/refresh-guard";
import { SyncConflictError } from "@/services/contracts";

type WriteState = "saving" | "saved" | "failed" | "queued" | "conflict";
export type WriteConflict = { reference: string; local: unknown; remote: unknown };
type PendingStatus = { collection: string; state: WriteState; durable: boolean; conflicts: WriteConflict[] };
type Writer = { flush: () => Promise<void>; persist: () => Promise<void>; restore: () => Promise<void>; resolve: (choice: "mine" | "server" | "both") => Promise<void> };
const writers = new Map<string, Writer>();
const states = new Map<string, PendingStatus>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const statusSnapshot = () => JSON.stringify([...states.values()].filter((item) => item.state !== "saved"));

export function usePendingWrites() {
  const json = React.useSyncExternalStore(subscribe, statusSnapshot, () => "[]");
  return React.useMemo(() => JSON.parse(json) as PendingStatus[], [json]);
}

export function useOperationalWriteStatus() {
  const pending = usePendingWrites();
  if (pending.some((item) => item.state === "conflict" || item.state === "failed")) return "failed";
  if (pending.some((item) => item.state === "queued")) return "queued";
  return pending.length ? "saving" : "saved";
}

/** Only resolves once every pending collection has been acknowledged by the server. */
export async function flushOperationalWrites() {
  await Promise.all([...writers.values()].map((writer) => writer.flush()));
}

export async function persistOperationalWrites() {
  await Promise.all([...writers.values()].map((writer) => writer.persist()));
}

export async function restoreOperationalWrites() {
  await Promise.all([...writers.values()].map((writer) => writer.restore()));
}

export async function resolveOperationalConflict(collection: string, choice: "mine" | "server" | "both") {
  const writer = writers.get(collection);
  if (!writer) throw new Error("Open the workspace containing this conflict before resolving it.");
  await writer.resolve(choice);
}

export function useOperationalCollection<T>(collection: string, initial: T[], scope: string | null | false) {
  const [items, setItems] = React.useState<T[]>(dataSource === "api" ? [] : initial);
  const current = React.useRef(items);
  const acknowledged = React.useRef(items);
  const inFlight = React.useRef<Promise<void> | null>(null);
  const localWrites = React.useRef<Promise<void>>(Promise.resolve());
  const persistedVersion = React.useRef<string | undefined>(undefined);
  const conflicts = React.useRef<WriteConflict[]>([]);

  const setStatus = React.useCallback((state: WriteState, durable: boolean) => {
    states.set(collection, { collection, state, durable, conflicts: conflicts.current });
    notify();
  }, [collection]);

  const persist = React.useCallback(() => {
    if (!scope) return Promise.resolve();
    if (current.current === acknowledged.current) return Promise.resolve();
    const next = current.current;
    const previous = acknowledged.current;
    const write = async () => {
      persistedVersion.current = await savePending(scope, collection, { previous, next }, persistedVersion.current);
    };
    const promise = localWrites.current.catch(() => undefined).then(write);
    localWrites.current = promise;
    return promise;
  }, [scope, collection]);

  const flush = React.useCallback((): Promise<void> => {
    if (!scope) return Promise.resolve();
    if (inFlight.current) return inFlight.current;
    if (conflicts.current.length) return Promise.reject(new Error("Resolve this collection's sync conflict before sending it."));
    if (current.current === acknowledged.current) return Promise.resolve();
    setStatus("saving", false);
    const write = async () => {
      while (current.current !== acknowledged.current) {
        await persist();
        const snapshot = current.current;
        const version = persistedVersion.current!;
        if (!navigator.onLine) { setStatus("queued", true); throw new Error("Saved on this device. It will retry when you reconnect."); }
        try { await services.operational.syncCollection(collection, acknowledged.current, snapshot,scope); }
        catch (error) {
          if (error instanceof SyncConflictError) {
            const local=current.current.find((item)=>collectionKey(item)===error.reference);
            conflicts.current=[{reference:error.reference,local,remote:error.remote??undefined}];
            acknowledged.current=acknowledged.current.filter((item)=>collectionKey(item)!==error.reference);
            if(error.remote!==null&&error.remote!==undefined)acknowledged.current=[...acknowledged.current,error.remote as T];
            setStatus("conflict",true);
          } else setStatus(navigator.onLine ? "failed" : "queued", true);
          throw error;
        }
        acknowledged.current = snapshot;
        await localWrites.current;
        await removePending(scope, collection, version);
        if (persistedVersion.current === version) persistedVersion.current = undefined;
      }
      setStatus("saved", true);
    };
    const promise = write().catch((error) => {
      const state = states.get(collection);
      if (state?.state === "saving") setStatus("failed", Boolean(persistedVersion.current));
      throw error;
    }).finally(() => { inFlight.current = null; });
    inFlight.current = promise;
    return promise;
  }, [scope, collection, persist, setStatus]);

  const restore = React.useCallback(async () => {
    if (!scope) return;
    const pending = await readPending<T>(scope, collection);
    if (!pending) return;
    persistedVersion.current = pending.version;
    const server = acknowledged.current;
    const merged = mergePending(pending.previous, pending.next, server);
    conflicts.current = merged.conflicts.map((reference) => ({
      reference, local: pending.next.find((item) => collectionKey(item) === reference),
      remote: server.find((item) => collectionKey(item) === reference),
    }));
    current.current = merged.records;
    setItems(merged.records);
    setStatus(conflicts.current.length ? "conflict" : "queued", true);
    if (!conflicts.current.length) {
      // Retain a dirty snapshot even if an interrupted request was already accepted remotely.
      acknowledged.current = [...server];
      void flush().catch(() => undefined);
    }
  }, [scope, collection, flush, setStatus]);

  const resolve = React.useCallback(async (choice: "mine" | "server" | "both") => {
    const pending = conflicts.current;
    if (!pending.length) return;
    const updated = new Map(current.current.map((item) => [collectionKey(item), item]));
    for (const conflict of pending) {
      if (choice === "mine") {
        if (conflict.local === undefined) updated.delete(conflict.reference);
        else updated.set(conflict.reference, conflict.local as T);
      } else if (choice === "both") {
        if (!conflict.local || typeof conflict.local !== "object" || collection === "evidenceLinks" || collection === "incidents") {
          throw new Error("This record cannot be duplicated. Keep the server version or explicitly choose the local version.");
        }
        const version = conflict.reference + "-REVIEW-" + crypto.randomUUID().slice(0, 8).toUpperCase();
        const local = conflict.local as Record<string, unknown>;
        const report = local.report && typeof local.report === "object" ? { ...local.report, state: "draft" } : undefined;
        const copy = { ...local, id: version, ref: version, conflictOf: conflict.reference, ...(local.state ? { state: "draft" } : {}), ...(report ? { report } : {}) };
        updated.set(version, copy as T);
      }
    }
    current.current = [...updated.values()];
    setItems(current.current);
    conflicts.current = [];
    try {
      await persist();
      setStatus("queued", true);
      await flush();
    } catch(error) {
      if(!conflicts.current.length)conflicts.current=pending;
      setStatus("conflict",Boolean(persistedVersion.current));
      throw error;
    }
  }, [collection, persist, flush, setStatus]);

  React.useEffect(() => {
    if (!scope) return;
    writers.set(collection, { flush, persist, restore, resolve });
    const reconnect = () => { void flush().catch(() => undefined); };
    window.addEventListener("online", reconnect);
    return () => {
      writers.delete(collection); states.delete(collection); notify();
      window.removeEventListener("online", reconnect);
    };
  }, [scope, collection, flush, persist, restore, resolve]);

  const set = React.useCallback<React.Dispatch<React.SetStateAction<T[]>>>((action) => {
    if (scope && conflicts.current.length) {
      toast({ tone: "warning", title: "Resolve the sync conflict first", description: "Your queued version and the server version have both been retained." });
      return;
    }
    current.current = typeof action === "function" ? (action as (items: T[]) => T[])(current.current) : action;
    setItems(current.current);
    if (scope) {
      if (conflicts.current.length) {
        setStatus("conflict", true);
        return;
      }
      setStatus("saving", false);
      void persist().then(flush).catch((error) => {
        const durable = Boolean(persistedVersion.current);
        if (states.get(collection)?.state === "saving") setStatus("failed", durable);
        toast({ tone: durable ? "warning" : "critical", title: durable ? "Saved locally; not synced" : "Record not saved",
          description: error instanceof Error ? error.message : "Retry sync before closing." });
      });
    }
  }, [scope, collection, persist, flush, setStatus]);

  const replace = React.useCallback((next: T[]) => {
    current.current = next;
    acknowledged.current = next;
    setItems(next);
  }, []);
  const beginRefresh = React.useCallback(() => {
    if(!scope || inFlight.current || conflicts.current.length || current.current !== acknowledged.current)return null;
    return current.current;
  }, [scope]);
  const finishRefresh = React.useCallback((expected:T[],remote:T[]) => {
    if(!scope || !canApplySnapshot(current.current,acknowledged.current,expected,!!inFlight.current,!!conflicts.current.length))return false;
    current.current=remote;acknowledged.current=remote;setItems(remote);return true;
  }, [scope]);
  return [items, set, replace, beginRefresh, finishRefresh] as const;
}
