import * as React from "react";
import { cn } from "@/lib/utils";

/** Monospace identifier: incident references, evidence IDs, collar numbers. */
export function Ref({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("font-mono text-[0.92em] tracking-tight text-fg-secondary", className)} {...props} />;
}

/** Monospace timestamp with machine-readable datetime. */
export function Timestamp({ iso, className, withDate = false }: { iso: string; className?: string; withDate?: boolean }) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
  const date = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Europe/London" });
  return (
    <time dateTime={iso} className={cn("font-mono text-xs tabular text-fg-muted", className)}>
      {withDate ? `${date} ${time}` : time}
    </time>
  );
}
