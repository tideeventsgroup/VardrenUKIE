import * as React from "react";
import {
  AlertOctagon, AlertTriangle, BadgeCheck, CircleDashed, CircleDot, Clock, CloudOff, EyeOff,
  FileLock2, HelpCircle, Loader2, MessageSquareWarning, RefreshCw, CheckCircle2, XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge, type BadgeTone } from "./badge";

/** Dot + label status indicator. Never rely on colour alone: always pair with text. */
export function StatusDot({ tone = "neutral", pulse, label, className }: { tone?: "neutral" | "info" | "success" | "warning" | "critical"; pulse?: boolean; label: string; className?: string }) {
  const color = {
    neutral: "bg-fg-muted",
    info: "bg-primary",
    success: "bg-success",
    warning: "bg-warning",
    critical: "bg-critical",
  }[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm text-fg-secondary", className)}>
      <span className="relative flex size-2">
        {pulse && <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-60", color)} />}
        <span className={cn("relative inline-flex size-2 rounded-full", color)} />
      </span>
      {label}
    </span>
  );
}

/* ---------- Incident priority: routine / urgent / critical ---------- */
export type Priority = "routine" | "urgent" | "critical";
const priorityMap: Record<Priority, { tone: BadgeTone; label: string; Icon: React.ElementType }> = {
  routine: { tone: "neutral", label: "Routine", Icon: CircleDot },
  urgent: { tone: "warning", label: "Urgent", Icon: AlertTriangle },
  critical: { tone: "critical", label: "Critical", Icon: AlertOctagon },
};
export function PriorityBadge({ priority, className }: { priority: Priority; className?: string }) {
  const { tone, label, Icon } = priorityMap[priority];
  return (
    <Badge tone={tone} className={className}>
      <Icon aria-hidden />
      {label}
    </Badge>
  );
}

/* ---------- Record lifecycle ---------- */
export type RecordState = "draft" | "submitted" | "in-review" | "approved" | "finalised" | "returned" | "closed";
const recordMap: Record<RecordState, { tone: BadgeTone; label: string }> = {
  draft: { tone: "outline", label: "Draft" },
  submitted: { tone: "info", label: "Submitted" },
  "in-review": { tone: "warning", label: "In review" },
  approved: { tone: "success", label: "Approved" },
  finalised: { tone: "solid", label: "Finalised" },
  returned: { tone: "warning", label: "Returned" },
  closed: { tone: "neutral", label: "Closed" },
};
export function RecordStateBadge({ state, className }: { state: RecordState; className?: string }) {
  const { tone, label } = recordMap[state];
  return <Badge tone={tone} className={className}>{label}</Badge>;
}

/* ---------- Information status: distinguish allegation / observation / verified ---------- */
export type InfoStatus = "verified" | "observed" | "reported" | "unverified";
const infoMap: Record<InfoStatus, { tone: BadgeTone; label: string; Icon: React.ElementType; hint: string }> = {
  verified: { tone: "success", label: "Verified", Icon: BadgeCheck, hint: "Confirmed by evidence or an authorised reviewer" },
  observed: { tone: "info", label: "Observed", Icon: CircleDot, hint: "Directly witnessed by a recording officer" },
  reported: { tone: "warning", label: "Allegation", Icon: MessageSquareWarning, hint: "Reported by a third party, not confirmed" },
  unverified: { tone: "outline", label: "Unverified", Icon: HelpCircle, hint: "Not yet reviewed" },
};
export function InfoStatusBadge({ status, className }: { status: InfoStatus; className?: string }) {
  const { tone, label, Icon, hint } = infoMap[status];
  return (
    <Badge tone={tone} className={className} title={hint}>
      <Icon aria-hidden />
      {label}
    </Badge>
  );
}

/* ---------- Synchronisation state (offline-first) ---------- */
export type SyncState = "local" | "queued" | "syncing" | "synced" | "failed" | "conflict";
const syncMap: Record<SyncState, { tone: BadgeTone; label: string; Icon: React.ElementType; spin?: boolean }> = {
  local: { tone: "outline", label: "Saved on device", Icon: CircleDashed },
  queued: { tone: "warning", label: "Waiting to sync", Icon: CloudOff },
  syncing: { tone: "info", label: "Syncing", Icon: Loader2, spin: true },
  synced: { tone: "success", label: "Synced", Icon: CheckCircle2 },
  failed: { tone: "warning", label: "Sync failed", Icon: XCircle },
  conflict: { tone: "warning", label: "Conflict", Icon: RefreshCw },
};
export function SyncBadge({ state, className }: { state: SyncState; className?: string }) {
  const { tone, label, Icon, spin } = syncMap[state];
  return (
    <Badge tone={tone} className={className}>
      <Icon className={cn(spin && "animate-spin")} aria-hidden />
      {label}
    </Badge>
  );
}

/* ---------- Access restriction ---------- */
export function RestrictionBadge({ level, className }: { level: "standard" | "restricted" | "sensitive"; className?: string }) {
  if (level === "standard") return null;
  return (
    <Badge tone="outline" className={cn("border-fg-secondary/40", className)}>
      {level === "restricted" ? <FileLock2 aria-hidden /> : <EyeOff aria-hidden />}
      {level === "restricted" ? "Restricted" : "Sensitive"}
    </Badge>
  );
}

export function ExpiryBadge({ label = "Review due", className }: { label?: string; className?: string }) {
  return (
    <Badge tone="warning" className={className}>
      <Clock aria-hidden />
      {label}
    </Badge>
  );
}
