import * as React from "react";
import { Lock, PenLine } from "lucide-react";
import { cn } from "@/lib/utils";
import { Timestamp } from "@/components/ui/ref";

export type TimelineItem = {
  id: string;
  at: string;
  title: string;
  body?: React.ReactNode;
  icon?: React.ElementType;
  tone?: "default" | "info" | "success" | "warning" | "critical";
  /** Finalised entries render locked. */
  locked?: boolean;
  /** Amendment: shown as a separate, linked record, never a silent edit. */
  amendmentOf?: string;
  author?: string;
  aside?: React.ReactNode;
};

const ring = {
  default: "border-border-strong bg-surface text-fg-secondary",
  info: "border-primary/40 bg-primary-subtle text-primary-subtle-foreground",
  success: "border-success/40 bg-success-subtle text-success-subtle-foreground",
  warning: "border-warning/40 bg-warning-subtle text-warning-subtle-foreground",
  critical: "border-critical/40 bg-critical-subtle text-critical-subtle-foreground",
};

export function Timeline({ items, className }: { items: TimelineItem[]; className?: string }) {
  return (
    <ol className={cn("relative", className)}>
      {items.map((item, i) => {
        const Icon = item.amendmentOf ? PenLine : item.icon;
        return (
          <li key={item.id} className="relative flex gap-3 pb-5 last:pb-0">
            {i < items.length - 1 && <span aria-hidden className="absolute left-[15px] top-8 bottom-0 w-px bg-border" />}
            <span className={cn("z-10 grid size-8 shrink-0 place-items-center rounded-full border", ring[item.tone ?? "default"])}>
              {Icon ? <Icon className="size-4" aria-hidden /> : <span className="size-1.5 rounded-full bg-current" />}
            </span>
            <div className={cn("min-w-0 flex-1 pt-1", item.amendmentOf && "rounded-md border border-dashed border-warning/50 bg-warning-subtle/40 p-2.5 pt-2")}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <Timestamp iso={item.at} />
                {item.author && <span className="text-xs text-fg-muted">{item.author}</span>}
                {item.locked && (
                  <span className="inline-flex items-center gap-1 text-2xs font-medium text-fg-muted">
                    <Lock className="size-3" aria-hidden /> Finalised
                  </span>
                )}
                {item.amendmentOf && <span className="text-2xs font-semibold uppercase tracking-wide text-warning-text">Amendment to {item.amendmentOf}</span>}
                {item.aside && <span className="ml-auto">{item.aside}</span>}
              </div>
              <p className="mt-0.5 text-sm font-medium text-fg">{item.title}</p>
              {item.body && <div className="mt-1 text-sm text-fg-secondary">{item.body}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
