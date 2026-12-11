import * as React from "react";
import { FileAudio, FileText, Film, Image as ImageIcon, ReceiptPoundSterling as Receipt, Video, Link2, ShieldCheck, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { Ref } from "@/components/ui/ref";

export type EvidenceKind = "photo" | "cctv" | "bwv" | "document" | "receipt" | "statement" | "audio" | "external";
const kindMeta: Record<EvidenceKind, { label: string; Icon: React.ElementType }> = {
  photo: { label: "Photograph", Icon: ImageIcon },
  cctv: { label: "CCTV export", Icon: Film },
  bwv: { label: "Body-worn video", Icon: Video },
  document: { label: "Document", Icon: FileText },
  receipt: { label: "Receipt", Icon: Receipt },
  statement: { label: "Statement", Icon: FileText },
  audio: { label: "Audio", Icon: FileAudio },
  external: { label: "External reference", Icon: Link2 },
};

/**
 * Evidence tile. Originals carry a solid "Original" marker and hash;
 * working copies are visibly marked and dashed so they can never be
 * mistaken for the master exhibit.
 */
export function EvidencePreview({ kind, reference, title, copy, duration, hash, className, src }: {
  kind: EvidenceKind; reference: string; title: string; copy: "original" | "working"; duration?: string; hash?: string; className?: string; src?: string;
}) {
  const { label, Icon } = kindMeta[kind];
  const original = copy === "original";
  return (
    <figure className={cn("overflow-hidden rounded-lg border bg-surface", original ? "border-border" : "border-dashed border-border-strong", className)}>
      <div className="relative grid aspect-video place-items-center bg-[repeating-linear-gradient(135deg,var(--surface-sunken)_0_10px,var(--neutral-subtle)_10px_20px)]">
        {src ? (
          kind === "bwv" || kind === "cctv" ? <video src={src} controls className="h-full w-full" preload="metadata" />
          : kind === "audio" ? <audio src={src} controls className="w-full" />
          : kind === "photo" || kind === "receipt" ? <img src={src} alt={title} className="h-full max-h-96 w-full object-contain" />
          : <iframe src={src} title={title} className="h-96 w-full" sandbox="" />
        ) : <Icon className="size-8 text-fg-muted" aria-hidden />}
        {duration && <span className="absolute bottom-2 right-2 rounded-sm bg-navy/85 px-1.5 py-0.5 font-mono text-2xs text-white">{duration}</span>}
        <span className={cn("absolute left-2 top-2 inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-2xs font-semibold uppercase tracking-wide",
          original ? "bg-navy text-white dark:bg-white dark:text-navy" : "border border-border-strong bg-surface text-fg-secondary")}>
          {original ? <ShieldCheck className="size-3" /> : <Copy className="size-3" />}
          {original ? "Original" : "Working copy"}
        </span>
      </div>
      <figcaption className="grid gap-0.5 p-3">
        <span className="text-2xs font-semibold uppercase tracking-wide text-fg-muted">{label}</span>
        <span className="truncate text-sm font-medium text-fg">{title}</span>
        <Ref className="text-xs">{reference}</Ref>
        {hash && <span className="truncate font-mono text-2xs text-fg-muted" title="SHA-256 at time of ingest">SHA-256 {hash}</span>}
      </figcaption>
    </figure>
  );
}
