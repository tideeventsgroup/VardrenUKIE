"use client";
import * as React from "react";
import { ChevronLeft, ChevronRight, Download, ExternalLink, Eye, FileText, FileType2, ImageIcon, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { services } from "@/services";
import { cn } from "@/lib/utils";
import type { Message } from "@/services/mock/data/ops";

type Purpose = "download" | "preview" | "thumbnail";
type Attached = Message & { file: NonNullable<Message["file"]> };

export const hasFile = (message: Message): message is Attached => Boolean(message.file);
export const fileKind = (type: string) => (type.startsWith("image/") ? "image" : type === "application/pdf" ? "pdf" : "text") as "image" | "pdf" | "text";

export function formatBytes(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}

/* Signed links are short-lived, so they are cached briefly and shared between thumbnails and previews. */
const cache = new Map<string, { url: string; at: number }>();
const pending = new Map<string, Promise<string>>();
export function attachmentUrl(id: string, purpose: Purpose) {
  const key = id + ":" + purpose;
  const hit = cache.get(key);
  if (hit && purpose !== "download" && Date.now() - hit.at < 200_000) return Promise.resolve(hit.url);
  const running = pending.get(key);
  if (running) return running;
  const request = services.communications.fileUrl(id, purpose).then(({ url }) => {
    cache.set(key, { url, at: Date.now() });
    return url;
  }).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

function useAttachmentUrl(id: string, purpose: Purpose, enabled: boolean) {
  const [state, setState] = React.useState<{ id: string; url?: string; error?: string }>({ id });
  React.useEffect(() => {
    if (!enabled) return;
    let live = true;
    attachmentUrl(id, purpose).then((url) => { if (live) setState({ id, url }); }).catch((error) => { if (live) setState({ id, error: error instanceof Error ? error.message : "This file could not be loaded." }); });
    return () => { live = false; };
  }, [id, purpose, enabled]);
  return state.id === id ? state : { id };
}

export async function downloadAttachment(message: Attached) {
  try {
    const url = await attachmentUrl(message.id, "download");
    const link = document.createElement("a");
    link.href = url;
    link.download = message.file.name;
    link.rel = "noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (error) {
    toast({ tone: "critical", title: "Attachment unavailable", description: error instanceof Error ? error.message : "Try again." });
  }
}

function useInView<T extends Element>() {
  const ref = React.useRef<T>(null);
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => {
    const node = ref.current;
    if (!node || seen) return;
    const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { setSeen(true); observer.disconnect(); } }, { rootMargin: "200px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [seen]);
  return [ref, seen] as const;
}

const tile: Record<"image" | "pdf" | "text", { Icon: React.ElementType; className: string; label: string }> = {
  image: { Icon: ImageIcon, className: "bg-primary-subtle text-primary-subtle-foreground", label: "Image" },
  pdf: { Icon: FileType2, className: "bg-critical-subtle text-critical-subtle-foreground", label: "PDF" },
  text: { Icon: FileText, className: "bg-neutral-subtle text-neutral-subtle-foreground", label: "Text" },
};

/** The file inside a chat message: a thumbnail for images, a card with Preview and Download for documents. */
export function AttachmentCard({ message, onOpen }: { message: Attached; onOpen: (id: string) => void }) {
  const kind = fileKind(message.file.type);
  const [ref, seen] = useInView<HTMLDivElement>();
  const thumb = useAttachmentUrl(message.id, "thumbnail", kind === "image" && seen);
  const [loaded, setLoaded] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const { Icon, className, label } = tile[kind];

  if (kind === "image") {
    return (
      <div ref={ref} className="grid w-64 max-w-full gap-1.5 sm:w-72">
        <button type="button" onClick={() => onOpen(message.id)} aria-label={`Preview ${message.file.name}`}
          className="group relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-xl bg-surface-sunken ring-1 ring-border focus-visible:outline-2 focus-visible:outline-focus">
          {thumb.url && !thumb.error && (
            // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL, not optimisable
            <img src={thumb.url} alt={message.file.name} onLoad={() => setLoaded(true)} className={cn("size-full object-cover transition-opacity", loaded ? "opacity-100" : "opacity-0")} />
          )}
          {!loaded && !thumb.error && <span aria-hidden className="absolute inset-0 animate-pulse bg-surface-hover" />}
          {thumb.error && <span className="grid gap-1 p-3 text-center text-xs text-fg-muted"><ImageIcon className="mx-auto size-6" />Preview unavailable</span>}
          <span className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><Maximize2 className="size-4" /></span>
        </button>
        <p className="flex items-center justify-between gap-2 px-0.5 text-xs text-fg-muted"><span className="truncate">{message.file.name}</span><span className="shrink-0">{formatBytes(message.file.size)}</span></p>
      </div>
    );
  }

  return (
    <div ref={ref} className="grid w-72 max-w-full gap-2 rounded-xl border border-border bg-surface p-3 text-fg shadow-sm">
      <button type="button" onClick={() => onOpen(message.id)} className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-focus">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-lg", className)}><Icon className="size-5" /></span>
        <span className="min-w-0"><span className="block truncate text-sm font-semibold">{message.file.name}</span><span className="text-xs text-fg-muted">{label} · {formatBytes(message.file.size)}</span></span>
      </button>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" className="flex-1" onClick={() => onOpen(message.id)}><Eye /> Preview</Button>
        <Button size="sm" variant="ghost" loading={busy} aria-label={`Download ${message.file.name}`} onClick={async () => { setBusy(true); await downloadAttachment(message); setBusy(false); }}><Download /></Button>
      </div>
    </div>
  );
}

/** Full-size viewer with previous/next across every file in the conversation. */
export function FilePreviewDialog({ files, openId, onClose, onChange }: { files: Attached[]; openId: string | null; onClose: () => void; onChange: (id: string) => void }) {
  const index = files.findIndex((item) => item.id === openId);
  const current = index >= 0 ? files[index] : undefined;
  const kind = current ? fileKind(current.file.type) : "text";
  const source = useAttachmentUrl(current?.id ?? "", "preview", Boolean(current));
  const step = React.useCallback((direction: -1 | 1) => { const next = files[index + direction]; if (next) onChange(next.id); }, [files, index, onChange]);
  React.useEffect(() => {
    if (!current) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "ArrowLeft") step(-1); if (event.key === "ArrowRight") step(1); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, step]);

  return (
    <Dialog open={Boolean(current)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="h-[90dvh] max-h-[90dvh] gap-3 overflow-hidden p-4 sm:h-[88dvh] sm:max-w-5xl sm:p-5" style={{ gridTemplateRows: "auto minmax(0,1fr) auto" }}>
        {current && (
          <>
            <div className="min-w-0 pr-10">
              <DialogTitle className="truncate">{current.file.name}</DialogTitle>
              <DialogDescription>{formatBytes(current.file.size)} · shared by {current.from} · {new Date(current.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" })}</DialogDescription>
            </div>
            <div className="relative min-h-0 overflow-hidden rounded-lg bg-surface-sunken ring-1 ring-border">
              {source.error ? (
                <div className="grid h-full place-items-center p-6 text-center text-sm text-fg-muted">{source.error}</div>
              ) : !source.url ? (
                <div className="grid h-full place-items-center text-sm text-fg-muted">Loading preview…</div>
              ) : kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                <img src={source.url} alt={current.file.name} className="size-full object-contain" />
              ) : (
                <iframe key={current.id} src={source.url} title={current.file.name} className={cn("size-full border-0", kind === "text" && "bg-white")} />
              )}
              {index > 0 && <button type="button" aria-label="Previous file" onClick={() => step(-1)} className="absolute left-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white hover:bg-black/70"><ChevronLeft /></button>}
              {index < files.length - 1 && <button type="button" aria-label="Next file" onClick={() => step(1)} className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white hover:bg-black/70"><ChevronRight /></button>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-fg-muted">{files.length > 1 ? `File ${index + 1} of ${files.length} in this conversation` : "Only people in this conversation can open this file."}</p>
              <div className="flex gap-2">
                {source.url && <Button variant="secondary" size="sm" onClick={() => window.open(source.url, "_blank", "noopener,noreferrer")}><ExternalLink /> Open in new tab</Button>}
                <Button size="sm" onClick={() => void downloadAttachment(current)}><Download /> Download</Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
