"use client";
import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";

/**
 * Confirmation for consequential actions. When `typeToConfirm` is set,
 * the user must type the value (used for destructive or irreversible steps).
 * `requireReason` captures an audit justification.
 */
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, destructive, typeToConfirm, requireReason, onConfirm }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description: string; confirmLabel: string;
  destructive?: boolean; typeToConfirm?: string; requireReason?: boolean; onConfirm: (reason?: string) => void;
}) {
  const [typed, setTyped] = React.useState("");
  const [reason, setReason] = React.useState("");
  const ok = (!typeToConfirm || typed === typeToConfirm) && (!requireReason || reason.trim().length >= 10);
  const change = (o: boolean) => { if (!o) { setTyped(""); setReason(""); } onOpenChange(o); };
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {requireReason && (
          <Field label="Reason (recorded in audit log)" htmlFor="cd-reason" required hint="At least 10 characters.">
            <Input id="cd-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        )}
        {typeToConfirm && (
          <Field label={`Type ${typeToConfirm} to confirm`} htmlFor="cd-type" required>
            <Input id="cd-type" value={typed} onChange={(e) => setTyped(e.target.value)} className="font-mono" autoComplete="off" />
          </Field>
        )}
        <DialogFooter>
          <Button variant="secondary" onClick={() => change(false)}>Cancel</Button>
          <Button variant={destructive ? "critical" : "primary"} disabled={!ok} onClick={() => { onConfirm(reason || undefined); change(false); }}>{confirmLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
