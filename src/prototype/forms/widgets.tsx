"use client";
import * as React from "react";
import { Eraser, PenTool, X, MapPin, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Timestamp } from "@/components/ui/ref";

/* ---------------- Signature pad ---------------- */
export function SignaturePad({ value, onChange, signer }: { value?: { data: string; at: string; by: string } | null; onChange: (v: { data: string; at: string; by: string } | null) => void; signer: string }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const drawing = React.useRef(false);
  const [dirty, setDirty] = React.useState(false);
  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * ref.current!.width, ((e.clientY - r.top) / r.height) * ref.current!.height];
  };
  if (value) {
    return (
      <div className="rounded-md border border-border bg-surface-sunken p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value.data} alt={`Signature of ${value.by}`} className="h-16 dark:invert" />
        <div className="mt-1 flex items-center justify-between text-xs text-fg-muted">
          <span>Signed by {value.by} · <Timestamp iso={value.at} withDate /></span>
          <button className="text-link hover:underline" onClick={() => onChange(null)}>Re-sign</button>
        </div>
      </div>
    );
  }
  return (
    <div className="grid gap-2">
      <canvas
        ref={ref} width={600} height={160} aria-label="Signature area. Draw with your finger or mouse."
        className="h-28 w-full touch-none rounded-md border border-dashed border-border-strong bg-surface"
        onPointerDown={(e) => { drawing.current = true; const c = ref.current!.getContext("2d")!; const [x, y] = pos(e); c.beginPath(); c.moveTo(x, y); c.lineWidth = 2.5; c.lineCap = "round"; c.strokeStyle = "#101D32"; }}
        onPointerMove={(e) => { if (!drawing.current) return; const c = ref.current!.getContext("2d")!; const [x, y] = pos(e); c.lineTo(x, y); c.stroke(); setDirty(true); }}
        onPointerUp={() => (drawing.current = false)} onPointerLeave={() => (drawing.current = false)}
      />
      <div className="flex gap-2">
        <Button size="sm" variant="ghost" onClick={() => { ref.current!.getContext("2d")!.clearRect(0, 0, 600, 160); setDirty(false); }}><Eraser /> Clear</Button>
        <Button size="sm" variant="secondary" disabled={!dirty} onClick={() => onChange({ data: ref.current!.toDataURL(), at: new Date().toISOString(), by: signer })}><PenTool /> Apply signature</Button>
      </div>
    </div>
  );
}

/* ---------------- Body diagram (front and back) ---------------- */
export type BodyMark = { id: string; view: "front" | "back"; x: number; y: number; kind: string; note: string; at: string };
const markKinds = ["Cut", "Abrasion", "Bruising", "Burn", "Swelling", "Bleeding", "Reported pain", "Suspected injury"];
const markColour: Record<string, string> = { Cut: "#DC2626", Abrasion: "#D97706", Bruising: "#7C3AED", Burn: "#EA580C", Swelling: "#0891B2", Bleeding: "#B91C1C", "Reported pain": "#2563EB", "Suspected injury": "#475569" };

function Figure({ view }: { view: "front" | "back" }) {
  return (
    <g fill="var(--surface-sunken)" stroke="var(--border-strong)" strokeWidth={1.5}>
      <circle cx="50" cy="12" r="8" />
      <rect x="44" y="20" width="12" height="5" rx="2" />
      <rect x="33" y="24" width="34" height="38" rx="7" />
      <rect x="22" y="26" width="9" height="34" rx="4.5" transform="rotate(8 26 26)" />
      <rect x="69" y="26" width="9" height="34" rx="4.5" transform="rotate(-8 74 26)" />
      <rect x="35" y="61" width="13" height="44" rx="6" />
      <rect x="52" y="61" width="13" height="44" rx="6" />
      {view === "back" ? <line x1="50" y1="26" x2="50" y2="60" strokeDasharray="2 2" /> : <circle cx="50" cy="48" r="1" fill="var(--border-strong)" />}
    </g>
  );
}

export function BodyDiagram({ value, onChange, readOnly }: { value: BodyMark[]; onChange?: (v: BodyMark[]) => void; readOnly?: boolean }) {
  const [kind, setKind] = React.useState(markKinds[0]);
  const add = (view: "front" | "back") => (e: React.MouseEvent<SVGSVGElement>) => {
    if (readOnly || !onChange) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 110;
    onChange([...value, { id: `${Date.now()}`, view, x, y, kind, note: "", at: new Date().toISOString() }]);
  };
  return (
    <div className="grid gap-3">
      {!readOnly && (
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Mark type">
          {markKinds.map((k) => (
            <button key={k} role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
              className={cn("inline-flex min-h-8 items-center gap-1.5 rounded-sm border px-2 text-xs", kind === k ? "border-primary bg-primary-subtle text-primary-subtle-foreground" : "border-border text-fg-secondary")}>
              <span className="size-2 rounded-full" style={{ background: markColour[k] }} />{k}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        {(["front", "back"] as const).map((view) => (
          <figure key={view} className="rounded-md border border-border bg-surface p-2">
            <figcaption className="mb-1 text-center text-2xs font-semibold uppercase tracking-wide text-fg-muted">{view === "front" ? "Front" : "Back"}</figcaption>
            <svg viewBox="0 0 100 110" className={cn("mx-auto h-56 w-full", !readOnly && "cursor-crosshair")} onClick={add(view)} role="img" aria-label={`${view} body diagram. ${readOnly ? "" : "Tap to mark an injury."}`}>
              <Figure view={view} />
              {value.filter((m) => m.view === view).map((m, i) => (
                <g key={m.id}>
                  <circle cx={m.x} cy={m.y} r="3.2" fill={markColour[m.kind]} stroke="white" strokeWidth="0.8" />
                  <text x={m.x} y={m.y + 1.1} textAnchor="middle" fontSize="3.4" fill="white" fontWeight="700">{value.indexOf(m) + 1}</text>
                  <title>{`${i + 1}. ${m.kind}`}</title>
                </g>
              ))}
            </svg>
          </figure>
        ))}
      </div>
      {value.length > 0 && (
        <ol className="grid gap-1.5">
          {value.map((m, i) => (
            <li key={m.id} className="flex items-start gap-2 rounded-md border border-border p-2">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-2xs font-bold text-white" style={{ background: markColour[m.kind] }}>{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{m.kind} <span className="font-normal text-fg-muted">· {m.view}</span> <Timestamp iso={m.at} /></p>
                {readOnly ? <p className="text-sm text-fg-secondary">{m.note}</p> : (
                  <input value={m.note} onChange={(e) => onChange?.(value.map((x) => (x.id === m.id ? { ...x, note: e.target.value } : x)))} placeholder="Size, appearance, what the patient reported" className="mt-1 h-9 w-full rounded-sm border border-border bg-surface px-2 text-sm" />
                )}
              </div>
              {!readOnly && <button aria-label="Remove mark" onClick={() => onChange?.(value.filter((x) => x.id !== m.id))} className="grid size-8 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover"><X className="size-4" /></button>}
            </li>
          ))}
        </ol>
      )}
      {!readOnly && value.length === 0 && <p className="text-xs text-fg-muted">Choose a type, then tap the diagram to mark a location. Add a note for each mark.</p>}
    </div>
  );
}

/* ---------------- Site diagram ---------------- */
export function SiteDiagram({ zones, value, onChange }: { zones: string[]; value?: { x: number; y: number; zone: string } | null; onChange: (v: { x: number; y: number; zone: string }) => void }) {
  const cols = 3, rows = Math.ceil(zones.length / cols);
  return (
    <div className="rounded-md border border-border bg-surface p-2">
      <svg viewBox="0 0 300 180" className="h-48 w-full cursor-crosshair" role="img" aria-label="Site plan. Tap to place a marker."
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * 300, y = ((e.clientY - r.top) / r.height) * 180;
          const c = Math.min(cols - 1, Math.floor(x / (300 / cols))), rr = Math.min(rows - 1, Math.floor(y / (180 / rows)));
          onChange({ x, y, zone: zones[rr * cols + c] ?? zones[0] });
        }}>
        {zones.map((z, i) => {
          const w = 300 / cols, h = 180 / rows, x = (i % cols) * w, y = Math.floor(i / cols) * h;
          return (
            <g key={z}>
              <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} rx="4" fill={value?.zone === z ? "var(--primary-subtle)" : "var(--surface-sunken)"} stroke="var(--border-strong)" />
              <text x={x + 10} y={y + 18} fontSize="10" fill="var(--text-secondary)">{z}</text>
            </g>
          );
        })}
        {value && <g transform={`translate(${value.x} ${value.y})`}><circle r="7" fill="var(--critical)" opacity="0.2" /><circle r="3.5" fill="var(--critical)" /></g>}
      </svg>
      <p className="flex items-center gap-1 px-1 text-xs text-fg-muted"><MapPin className="size-3" /> {value ? `Marked: ${value.zone}` : "Tap the plan to mark the location"}</p>
    </div>
  );
}

/* ---------------- Checklist ---------------- */
export function Checklist({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <ul className="grid gap-1.5">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <li key={o}>
            <button type="button" onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])} aria-pressed={on}
              className={cn("flex min-h-11 w-full items-center gap-3 rounded-md border px-3 text-left text-sm", on ? "border-success/40 bg-success-subtle text-success-subtle-foreground" : "border-border bg-surface")}>
              <span className={cn("grid size-5 place-items-center rounded-[5px] border", on ? "border-success bg-success text-white" : "border-border-strong")}>{on && "✓"}</span>
              {o}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function AddRowButton({ onClick, label }: { onClick: () => void; label: string }) {
  return <Button type="button" variant="subtle" size="sm" onClick={onClick}><Plus /> {label}</Button>;
}
