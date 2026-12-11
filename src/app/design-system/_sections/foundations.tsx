import * as React from "react";
import {
  Home, Search, Plus, Activity, UserRound, NotebookPen, AlertTriangle, Radar, FolderLock, Wifi, WifiOff, Bell, MapPin,
} from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { brandPalette, semanticTokens, radii } from "@/lib/design-tokens";
import { Section, Specimen } from "./section";

export function BrandSection() {
  return (
    <Section id="brand" title="Brand" description="The supplied wordmark is the only logo. It is never redrawn, stretched, outlined or placed in a shield. Use the reverse version on Midnight Navy and dark surfaces.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid h-48 place-items-center rounded-lg border border-border bg-white"><Wordmark height={56} /></div>
        <div className="grid h-48 place-items-center rounded-lg bg-[#101D32]"><Wordmark height={56} tone="reverse" /></div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Specimen label="Tagline"><p className="font-brand text-2xl font-extrabold tracking-tight text-fg">Empowering the frontline.</p></Specimen>
        <Specimen label="Brand statement"><p className="font-brand text-lg font-extrabold tracking-tight text-fg">One officer. One device. One platform.</p></Specimen>
        <Specimen label="Clear space and minimum size">
          <p className="text-sm text-fg-secondary">Keep clear space equal to the height of the dot on all sides. Minimum height 16px on screen. Never use on Signal Blue or photographs without a navy or white panel.</p>
        </Specimen>
      </div>
    </Section>
  );
}

export function ColourSection() {
  return (
    <Section id="colour" title="Colour" description="Brand colours are primitives. Components use semantic tokens, which switch between light and dark mode. Red is reserved for emergencies, critical alerts and destructive actions.">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Object.entries(brandPalette).map(([k, v]) => (
          <div key={k} className="overflow-hidden rounded-lg border border-border bg-surface">
            <div className="h-16 border-b border-border" style={{ background: v.hex }} />
            <div className="p-2.5">
              <p className="text-sm font-medium capitalize text-fg">{k.replace(/([A-Z])/g, " $1")}</p>
              <p className="font-mono text-xs text-fg-muted">{v.hex}</p>
              <p className="mt-1 text-xs text-fg-secondary">{v.use}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 overflow-hidden rounded-lg border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-surface-sunken text-left text-2xs uppercase tracking-wide text-fg-muted">
            <tr><th className="px-3 py-2">Semantic token</th><th className="px-3 py-2">Light</th><th className="px-3 py-2">Dark</th><th className="px-3 py-2">Use</th></tr>
          </thead>
          <tbody>
            {semanticTokens.map((t) => (
              <tr key={t.token} className="border-t border-border">
                <td className="px-3 py-2 font-mono text-xs text-fg">{t.token}</td>
                <td className="px-3 py-2"><span className="inline-flex items-center gap-2 font-mono text-xs text-fg-secondary"><span className="size-4 rounded-sm border border-border" style={{ background: t.light }} />{t.light}</span></td>
                <td className="px-3 py-2"><span className="inline-flex items-center gap-2 font-mono text-xs text-fg-secondary"><span className="size-4 rounded-sm border border-border" style={{ background: t.dark }} />{t.dark}</span></td>
                <td className="px-3 py-2 text-fg-secondary">{t.use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-surface p-3 text-sm"><span className="mb-1 block font-semibold text-fg">Routine</span><span className="text-fg-secondary">Neutral slate. The default for most work. No colour means nothing needs attention.</span></div>
        <div className="rounded-lg border border-warning/40 bg-warning-subtle p-3 text-sm"><span className="mb-1 block font-semibold text-warning-subtle-foreground">Urgent / attention</span><span className="text-warning-subtle-foreground">Amber. Pending sync, review due, urgent priority.</span></div>
        <div className="rounded-lg border border-critical/40 bg-critical-subtle p-3 text-sm"><span className="mb-1 block font-semibold text-critical-subtle-foreground">Critical only</span><span className="text-critical-subtle-foreground">Red. Emergency assistance, critical incidents, destructive actions. Never decorative.</span></div>
      </div>
    </Section>
  );
}

export function TypeSection() {
  const scale = [
    ["text-2xl font-semibold", "Page title (desktop) · Inter 24/32 600"],
    ["text-xl font-semibold", "Page title (mobile) · Inter 20/28 600"],
    ["text-lg font-semibold", "Section title · Inter 18/26 600"],
    ["text-md", "Mobile body and inputs · Inter 16/24 400"],
    ["text-base", "Body · Inter 15/22 400"],
    ["text-sm", "Dense UI, tables · Inter 13/20 400"],
    ["text-xs text-fg-muted", "Meta and captions · Inter 12/16 400"],
    ["text-2xs font-semibold uppercase tracking-wide text-fg-muted", "Overline labels · Inter 11/16 600"],
  ];
  return (
    <Section id="type" title="Typography" description="Inter for every interface surface. Poppins ExtraBold only for brand moments. JetBrains Mono for references, timestamps and identifiers so they read unambiguously (0 vs O, 1 vs l).">
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Specimen label="Interface scale">
          <ul className="grid gap-3">
            {scale.map(([cls, label]) => (
              <li key={label} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3 last:border-0 last:pb-0">
                <span className={cls}>Theft from Unit 14, suspect left via east mall</span>
                <span className="font-mono text-2xs text-fg-muted">{label}</span>
              </li>
            ))}
          </ul>
        </Specimen>
        <div className="grid gap-4">
          <Specimen label="Brand · Poppins 800"><p className="font-brand text-3xl font-extrabold tracking-tight">Empowering the frontline.</p></Specimen>
          <Specimen label="Identifiers · JetBrains Mono">
            <ul className="grid gap-1.5 font-mono text-sm text-fg">
              <li>INC-QGT-2026-04821</li>
              <li>EVD-0093-ORIG</li>
              <li>NRG-4417</li>
              <li className="text-fg-muted">05 Dec 2026 14:12:07 GMT</li>
            </ul>
          </Specimen>
        </div>
      </div>
    </Section>
  );
}

export function LayoutSection() {
  const spaces = [1, 2, 3, 4, 6, 8, 12, 16];
  const icons = [Home, Search, Plus, Activity, UserRound, NotebookPen, AlertTriangle, Radar, FolderLock, Wifi, WifiOff, Bell, MapPin];
  return (
    <Section id="layout" title="Spacing, radius and icons" description="4px base unit. Restrained radii from 6 to 12px. Lucide icons at 16px in dense UI, 20px default, 24px in the officer app grid, 1.75px stroke.">
      <div className="grid gap-4 lg:grid-cols-3">
        <Specimen label="Spacing (×4px)">
          <ul className="grid gap-2">
            {spaces.map((s) => (
              <li key={s} className="flex items-center gap-3 text-xs">
                <span className="w-14 font-mono text-fg-muted">{s * 4}px</span>
                <span className="h-3 rounded-sm bg-primary" style={{ width: s * 4 }} />
              </li>
            ))}
          </ul>
        </Specimen>
        <Specimen label="Radius">
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(radii).map(([k, v]) => (
              <div key={k} className="grid gap-1 text-xs">
                <div className="h-14 border-2 border-primary bg-primary-subtle" style={{ borderRadius: v }} />
                <span className="font-mono text-fg-muted">{k} · {v}px</span>
              </div>
            ))}
          </div>
        </Specimen>
        <Specimen label="Icons and touch targets">
          <div className="flex flex-wrap gap-1">
            {icons.map((I, i) => <span key={i} className="grid size-11 place-items-center rounded-md border border-border text-fg"><I className="size-5" strokeWidth={1.75} /></span>)}
          </div>
          <p className="mt-3 text-xs text-fg-secondary">Minimum touch target 44×44px; primary mobile actions 48px for gloved and rugged-device use. WCAG 2.2 AA target size is met everywhere.</p>
        </Specimen>
      </div>
    </Section>
  );
}
