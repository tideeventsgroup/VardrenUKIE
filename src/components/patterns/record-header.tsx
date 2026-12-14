"use client";
import * as React from "react";
import { MoreHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Ref } from "@/components/ui/ref";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";

export type RecordAction = { label: string; run: () => void; tone?: "critical" };

/**
 * One header for every record panel in Vardren: reference, title, status chips, an actions menu and close.
 * Using the same header everywhere keeps the reference and the actions where people expect them.
 */
export function RecordHeader({ reference, title, kind, chips, actions = [], onClose }: { reference: string; title: string; kind?: string; chips?: React.ReactNode; actions?: RecordAction[]; onClose: () => void }) {
  const copy = () => {
    void navigator.clipboard?.writeText(reference).then(() => toast({ tone: "success", title: "Reference copied", description: reference }), () => toast({ tone: "warning", title: "Could not copy", description: "Select the reference and copy it manually." }));
  };
  return (
    <div className="sticky top-0 z-10 flex items-start justify-between gap-2 border-b border-border bg-surface p-4">
      <div className="min-w-0 grid gap-1">
        <p className="flex items-center gap-2 text-xs text-fg-muted">{kind && <span>{kind}</span>}<Ref>{reference}</Ref></p>
        <h2 className="text-base font-semibold leading-snug">{title}</h2>
        {chips && <div className="flex flex-wrap gap-1.5 pt-0.5">{chips}</div>}
      </div>
      <div className="flex shrink-0 items-center">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button size="icon-sm" variant="ghost" aria-label="Record actions"><MoreHorizontal /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={copy}>Copy reference</DropdownMenuItem>
            {actions.map((action) => <DropdownMenuItem key={action.label} tone={action.tone} onSelect={action.run}>{action.label}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button size="icon-sm" variant="ghost" aria-label="Close detail" onClick={onClose}><X /></Button>
      </div>
    </div>
  );
}
