"use client";
import * as React from "react";
import { fontStacks, themeVariables, defaultLabels, brandConfigSchema, type LabelKey } from "@/domain/brand";
import type { PublicBrand } from "@/server/brand-types";

/**
 * The brand the browser is currently showing. It is only ever cosmetic: it comes from the server (the published version of the
 * organisation the session belongs to, or, before sign-in, the published public subset for a slug), is cached for a fast first
 * paint, and is never used to decide what data a person may see.
 */
type State = { brand: PublicBrand | null; slug: string | null };
let state: State = { brand: null, slug: null };
/** The organisation a signed-in session belongs to. While set, a public (pre-sign-in) lookup for any slug can never replace the signed-in brand. */
let signedInSlug: string | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const cacheKey = (slug: string) => `opero.brand.${slug}`;
const safe = <T,>(fn: () => T, fallback: T): T => { try { return fn(); } catch { return fallback; } };

/** Called with the brand the server returned for the signed-in session. */
export function setBrand(brand: PublicBrand | null, slug: string | null) {
  signedInSlug = slug;
  state = { brand, slug };
  if (slug) safe(() => { if (brand) localStorage.setItem(cacheKey(slug), JSON.stringify(brand)); else localStorage.removeItem(cacheKey(slug)); localStorage.setItem("opero.brand.org", slug); }, undefined);
  emit();
}
/** First paint: use the last brand this browser saw for the slug, then refresh from the server. */
export function primeBrand(slug: string) {
  if (signedInSlug) return;
  const cached = safe(() => localStorage.getItem(cacheKey(slug)), null);
  if (cached) { const parsed = safe(() => JSON.parse(cached) as PublicBrand, null); if (parsed && typeof parsed.version === "number") { state = { brand: parsed, slug }; emit(); } }
}
export async function loadPublicBrand(slug: string) {
  if (!/^[a-z0-9-]{2,63}$/.test(slug)) return;
  primeBrand(slug);
  const response = await fetch(`/api/brand/public?org=${encodeURIComponent(slug)}`, { credentials: "omit" }).catch(() => null);
  if (!response?.ok) return;
  const body = (await response.json()) as { brand: PublicBrand | null };
  if (signedInSlug) return; // a signed-in session already has its own organisation's brand; never overwrite it with another slug's
  state = { brand: body.brand, slug };
  safe(() => { if (body.brand) localStorage.setItem(cacheKey(slug), JSON.stringify(body.brand)); else localStorage.removeItem(cacheKey(slug)); localStorage.setItem("opero.brand.org", slug); }, undefined);
  emit();
}
/** Sign-out or switching organisation: forget the signed-in brand so the next person never sees the previous organisation's look. */
export function clearSignedInBrand() {
  signedInSlug = null;
  state = { brand: null, slug: null };
  emit();
}
export const lastBrandSlug = () => safe(() => localStorage.getItem("opero.brand.org"), null);

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useBrand = () => React.useSyncExternalStore(subscribe, () => state.brand, () => null);
export function useLabel() {
  const brand = useBrand();
  return React.useCallback((key: LabelKey) => brand?.labels?.[key]?.trim() || defaultLabels[key], [brand]);
}
export const brandName = (brand: PublicBrand | null) => brand?.appName?.trim() || "Opero";

/** CSS for a brand: colours and font only. Status colours, focus rings and emergency controls are never touched. */
export function brandCss(brand: PublicBrand): string {
  const parsed = brandConfigSchema.safeParse({ colours: brand.colours, font: brand.font });
  if (!parsed.success) return "";
  const block = (selector: string, vars: Record<string, string>) => `${selector}{${Object.entries(vars).map(([key, value]) => `${key}:${value}`).join(";")}}`;
  const light = themeVariables(parsed.data, "light"), dark = themeVariables(parsed.data, "dark");
  const font = brand.font !== "geist" ? `:root{--font-sans:${fontStacks[brand.font].css}}` : "";
  return [block(":root,[data-theme=\"light\"]", light), block("[data-theme=\"dark\"]", dark), font].join("\n");
}

/** Non-hook read for code that runs outside React rendering, such as PDF export. */
export const currentBrand = () => state.brand;
