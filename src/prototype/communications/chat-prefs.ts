"use client";
import * as React from "react";

/** Per-device chat preferences: pinned and muted conversations, unsent drafts and desktop alerts. Nothing here is shared or sensitive. */
type Prefs = { pinned: string[]; muted: string[]; alerts: boolean };
const KEY = "vardren.chat-prefs", DRAFTS = "vardren.chat-drafts";
const empty: Prefs = { pinned: [], muted: [], alerts: false };
const listeners = new Set<() => void>();
let cache: Prefs | null = null;

function load(): Prefs {
  if (cache) return cache;
  try { const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Partial<Prefs> | null; cache = { pinned: raw?.pinned ?? [], muted: raw?.muted ?? [], alerts: Boolean(raw?.alerts) }; } catch { cache = { ...empty }; }
  return cache;
}
function save(next: Prefs) { cache = next; try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable */ } listeners.forEach((listener) => listener()); }

export function useChatPrefs() {
  const prefs = React.useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, load, () => empty);
  const toggle = React.useCallback((field: "pinned" | "muted", id: string) => { const current = load(); save({ ...current, [field]: current[field].includes(id) ? current[field].filter((item) => item !== id) : [...current[field], id] }); }, []);
  const setAlerts = React.useCallback((alerts: boolean) => save({ ...load(), alerts }), []);
  return { ...prefs, toggle, setAlerts };
}

export function readDraft(channel: string): string { try { return (JSON.parse(window.sessionStorage.getItem(DRAFTS) ?? "{}") as Record<string, string>)[channel] ?? ""; } catch { return ""; } }
export function writeDraft(channel: string, text: string) {
  try { const all = JSON.parse(window.sessionStorage.getItem(DRAFTS) ?? "{}") as Record<string, string>; if (text.trim()) all[channel] = text; else delete all[channel]; window.sessionStorage.setItem(DRAFTS, JSON.stringify(all)); window.dispatchEvent(new Event("vardren-drafts")); } catch { /* storage unavailable */ }
}
export function useDrafts() {
  return React.useSyncExternalStore((cb) => { window.addEventListener("vardren-drafts", cb); return () => window.removeEventListener("vardren-drafts", cb); }, () => { try { return window.sessionStorage.getItem(DRAFTS) ?? "{}"; } catch { return "{}"; } }, () => "{}");
}
