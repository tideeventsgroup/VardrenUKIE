"use client";
import * as React from "react";
import { FileText, Image as ImageIcon, Upload, X, RotateCcw, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { dataSource } from "@/services";

export type UploadItem = { id: string; name: string; size: number; progress: number; status: "uploading" | "done" | "failed" | "queued" };

function fmt(b: number) {
  return b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`;
}

/** Drop zone + per-file progress. Simulates progress for the prototype. */
export function FileUpload({ accept, hint = "Photos, CCTV exports and PDFs. Up to 50 MB per file.", className, onFilesSelected, onReady }: { accept?: string; hint?: string; className?: string; onFilesSelected?: (files: File[]) => void; onReady?: (openPicker: () => void) => void }) {
  const [items, setItems] = React.useState<UploadItem[]>(() => dataSource === "api" ? [] : [
    { id: "a", name: "IMG_20261205_1412.jpg", size: 3_400_000, progress: 100, status: "done" },
    { id: "b", name: "CCTV_Cam04_1405-1420.mp4", size: 182_000_000, progress: 46, status: "uploading" },
    { id: "c", name: "receipt_scan.pdf", size: 220_000, progress: 0, status: "failed" },
  ]);
  const [drag, setDrag] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (dataSource === "api") return;
    const t = setInterval(() => {
      setItems((xs) => xs.map((x) => x.status === "uploading" ? { ...x, progress: Math.min(100, x.progress + 4), status: x.progress + 4 >= 100 ? "done" : "uploading" } : x));
    }, 400);
    return () => clearInterval(t);
  }, []);
  const openPicker = React.useCallback(() => input.current?.click(), []);
  React.useEffect(() => { onReady?.(openPicker); }, [onReady, openPicker]);

  const add = (files: FileList | null) => {
    if (!files) return;
    const selected = Array.from(files);
    onFilesSelected?.(selected);
    setItems((xs) => [...xs, ...selected.map((f, i) => ({ id: `${Date.now()}-${i}`, name: f.name, size: f.size, progress: 0, status: dataSource === "api" ? "queued" as const : "uploading" as const }))]);
  };

  return (
    <div className={cn("grid gap-3", className)}>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
        className={cn("flex flex-col items-center gap-2 rounded-lg border border-dashed border-border-strong bg-surface-sunken px-4 py-6 text-center transition-colors hover:border-primary", drag && "border-primary bg-primary-subtle")}
      >
        <Upload className="size-5 text-fg-muted" aria-hidden />
        <span className="text-sm font-medium text-fg">Add files or drag them here</span>
        <span className="text-xs text-fg-muted">{hint}</span>
      </button>
      <input ref={input} type="file" multiple accept={accept} className="sr-only" onChange={(e) => add(e.target.files)} />
      <ul className="grid gap-2">
        {items.map((it) => {
          const Icon = /\.(jpe?g|png|heic)$/i.test(it.name) ? ImageIcon : FileText;
          return (
            <li key={it.id} className="flex items-center gap-3 rounded-md border border-border bg-surface p-2.5">
              <Icon className="size-5 shrink-0 text-fg-muted" aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-fg">{it.name}</p>
                  <span className="shrink-0 font-mono text-2xs text-fg-muted">{fmt(it.size)}</span>
                </div>
                {it.status === "uploading" && (
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-neutral-subtle" role="progressbar" aria-valuenow={it.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${it.name}`}>
                    <div className="h-full bg-primary transition-[width]" style={{ width: `${it.progress}%` }} />
                  </div>
                )}
                {it.status === "done" && <p className="mt-0.5 flex items-center gap-1 text-xs text-success-text"><CheckCircle2 className="size-3" /> Uploaded and hashed</p>}
                {it.status === "failed" && <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-warning-text"><AlertCircle className="size-3" /> Upload failed. Kept on device.</p>}
              </div>
              {it.status === "failed" ? (
                <button aria-label={`Retry ${it.name}`} onClick={() => setItems((xs) => xs.map((x) => x.id === it.id ? { ...x, status: "uploading", progress: 0 } : x))} className="grid size-9 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover"><RotateCcw className="size-4" /></button>
              ) : (
                <button aria-label={`Remove ${it.name}`} onClick={() => setItems((xs) => xs.filter((x) => x.id !== it.id))} className="grid size-9 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover"><X className="size-4" /></button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
