import * as React from "react";
import {
  NotebookPen, AlertTriangle, Radar, UsersRound, Car, Ban, FolderLock, FileSignature, Route, Megaphone,
  MessagesSquare, ListChecks, ClipboardList, FileText, Building2, HeartPulse,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type AppId =
  | "notebook" | "incidents" | "intelligence" | "persons" | "vehicles" | "exclusions" | "evidence" | "statements"
  | "patrols" | "briefings" | "comms" | "tasks" | "forms" | "documents" | "site" | "safety";

export const apps: Record<AppId, { label: string; Icon: React.ElementType }> = {
  notebook: { label: "Notebook", Icon: NotebookPen },
  incidents: { label: "Incidents", Icon: AlertTriangle },
  intelligence: { label: "Intelligence", Icon: Radar },
  persons: { label: "Persons", Icon: UsersRound },
  vehicles: { label: "Vehicles", Icon: Car },
  exclusions: { label: "Exclusions", Icon: Ban },
  evidence: { label: "Evidence", Icon: FolderLock },
  statements: { label: "Statements", Icon: FileSignature },
  patrols: { label: "Patrols", Icon: Route },
  briefings: { label: "Briefings", Icon: Megaphone },
  comms: { label: "Comms", Icon: MessagesSquare },
  tasks: { label: "Tasks", Icon: ListChecks },
  forms: { label: "Forms", Icon: ClipboardList },
  documents: { label: "Documents", Icon: FileText },
  site: { label: "Site info", Icon: Building2 },
  safety: { label: "Officer safety", Icon: HeartPulse },
};

/** Operational terminal grid: square tiles, tight gutters, labels always visible. */
export function AppGrid({ order, counts = {}, onOpen, className }: { order: AppId[]; counts?: Partial<Record<AppId, number>>; onOpen?: (id: AppId) => void; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-4 gap-px overflow-hidden rounded-lg border border-border bg-border", className)}>
      {order.map((id) => {
        const { label, Icon } = apps[id];
        const n = counts[id];
        return (
          <li key={id} className="bg-surface">
            <button onClick={() => onOpen?.(id)} className="relative flex aspect-square w-full flex-col items-center justify-center gap-1.5 px-1 text-fg hover:bg-surface-hover active:bg-primary-subtle">
              <Icon className={cn("size-6", id === "safety" ? "text-critical-text" : "text-brand dark:text-light-blue")} strokeWidth={1.75} aria-hidden />
              <span className="text-center text-2xs font-medium leading-tight sm:text-xs">{label}</span>
              {n ? <span className="absolute right-1.5 top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-sm bg-primary px-1 text-[10px] font-bold text-white tabular" aria-label={`${n} new`}>{n}</span> : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
