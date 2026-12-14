"use client";
import * as React from "react";
import { Megaphone, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { useVardren, D } from "../store";
import { makeMessage, priorityLabel } from "./compose";
import type { Channel, MessageKind, MessagePriority } from "@/services/mock/data/ops";

const kinds: { id: Extract<MessageKind, "broadcast" | "checkin">; label: string; hint: string }[] = [
  { id: "broadcast", label: "Instruction or information", hint: "Everyone selected must acknowledge." },
  { id: "checkin", label: "Welfare check-in", hint: "Officers confirm they are safe with one tap." },
];

/** Supervisors and control send one tracked message to several channels at once. */
export function BroadcastDialog({ open, onOpenChange, channels, onSent }: { open: boolean; onOpenChange: (open: boolean) => void; channels: Channel[]; onSent?: (channelId: string) => void }) {
  const s = useVardren();
  const [kind, setKind] = React.useState<"broadcast" | "checkin">("broadcast");
  const [priority, setPriority] = React.useState<MessagePriority>("urgent");
  const [text, setText] = React.useState("");
  const [targets, setTargets] = React.useState<string[]>([]);
  const targetable = channels.filter((channel) => channel.kind !== "direct");
  const reset = () => { setText(""); setTargets([]); setKind("broadcast"); setPriority("urgent"); };
  const toggle = (id: string) => setTargets((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  const valid = text.trim().length > 0 && targets.length > 0;

  const send = () => {
    if (!valid) return;
    const batch = targets.map((channel) => makeMessage({ channel, text, priority, kind, requireAck: true }));
    s.setMessages((all) => [...all, ...batch]);
    toast({ tone: "success", title: kind === "checkin" ? "Check-in requested" : "Broadcast sent", description: `${batch.length} channel${batch.length === 1 ? "" : "s"}. Acknowledgements are tracked on each message.` });
    onSent?.(targets[0]);
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle className="flex items-center gap-2"><Megaphone className="size-5 text-primary" /> New broadcast</DialogTitle><DialogDescription>Send one message to several channels and see who has acknowledged it.</DialogDescription></DialogHeader>
        <div role="radiogroup" aria-label="Broadcast type" className="grid gap-2 sm:grid-cols-2">
          {kinds.map((item) => (
            <button key={item.id} type="button" role="radio" aria-checked={kind === item.id} onClick={() => setKind(item.id)} className={cn("rounded-lg border p-3 text-left text-sm", kind === item.id ? "border-primary bg-primary-subtle" : "border-border hover:bg-surface-hover")}>
              <span className="block font-semibold">{item.label}</span><span className="text-xs text-fg-muted">{item.hint}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="broadcast-text" className="text-sm font-medium">Message</label>
          <Textarea id="broadcast-text" rows={3} value={text} maxLength={2000} onChange={(event) => setText(event.target.value)} placeholder={kind === "checkin" ? "Please confirm you are safe and where you are." : "What does everyone need to know or do?"} />
        </div>
        <div role="radiogroup" aria-label="Priority" className="flex gap-2">
          {(["normal", "urgent", "critical"] as const).map((item) => (
            <button key={item} type="button" role="radio" aria-checked={priority === item} onClick={() => setPriority(item)}
              className={cn("flex-1 rounded-md border px-3 py-1.5 text-sm font-medium", priority === item ? (item === "critical" ? "border-critical bg-critical-subtle text-critical-subtle-foreground" : item === "urgent" ? "border-warning bg-warning-subtle text-warning-text" : "border-primary bg-primary-subtle") : "border-border hover:bg-surface-hover")}>{priorityLabel[item]}</button>
          ))}
        </div>
        <fieldset className="grid gap-1.5"><legend className="text-sm font-medium">Send to</legend>
          <div className="grid max-h-44 gap-1 overflow-y-auto rounded-lg border border-border p-1.5">
            {targetable.length === 0 && <p className="p-2 text-sm text-fg-muted">There are no channels you can broadcast to.</p>}
            {targetable.map((channel) => (
              <label key={channel.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-hover">
                <input type="checkbox" checked={targets.includes(channel.id)} onChange={() => toggle(channel.id)} className="size-4 accent-(--primary)" />{channel.name}
              </label>
            ))}
          </div>
          {targetable.length > 1 && <button type="button" className="justify-self-start text-xs font-medium text-primary" onClick={() => setTargets(targets.length === targetable.length ? [] : targetable.map((channel) => channel.id))}>{targets.length === targetable.length ? "Clear all" : "Select all"}</button>}
        </fieldset>
        <DialogFooter><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button disabled={!valid} onClick={send}><Megaphone /> Send to {targets.length || "…"} channel{targets.length === 1 ? "" : "s"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** One-tap request for urgent help to the people who can respond. It never replaces calling 999. */
export function EmergencyDialog({ open, onOpenChange, channels, defaultChannel, onSent }: { open: boolean; onOpenChange: (open: boolean) => void; channels: Channel[]; defaultChannel?: string; onSent?: (channelId: string) => void }) {
  const s = useVardren();
  const writable = channels.filter((channel) => channel.kind !== "announcement" || s.can("ops.supervise") || s.can("command"));
  const preferred = writable.find((channel) => channel.id === defaultChannel) ?? writable.find((channel) => channel.kind === "site" && channel.siteId === s.siteId) ?? writable.find((channel) => channel.kind === "site") ?? writable[0];
  const [channelId, setChannelId] = React.useState<string>("");
  const [note, setNote] = React.useState("");
  const target = writable.find((channel) => channel.id === channelId) ?? preferred;

  const send = () => {
    if (!target) return;
    const where = s.site.name;
    const message = makeMessage({ channel: target.id, kind: "alert", priority: "critical", requireAck: true, text: `EMERGENCY: ${D.me.name} needs urgent assistance at ${where}.${note.trim() ? ` ${note.trim()}` : ""}` });
    s.setMessages((all) => [...all, message]);
    toast({ tone: "critical", title: "Emergency alert sent", description: `Posted to ${target.name}. If anyone is in danger, call 999 now.` });
    onSent?.(target.id);
    setNote("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle className="flex items-center gap-2 text-critical"><ShieldAlert className="size-5" /> Send emergency alert</DialogTitle><DialogDescription>Posts a critical alert that must be acknowledged by the people in the channel.</DialogDescription></DialogHeader>
        <p className="rounded-lg border border-critical bg-critical-subtle p-3 text-sm text-critical-subtle-foreground"><strong>Call 999 first if anyone is in immediate danger.</strong> This alert is a message in Vardren. It does not contact the emergency services and it is not a monitored alarm.</p>
        {writable.length === 0 ? <p className="text-sm text-fg-muted">There is no channel you can post to.</p> : (
          <>
            <div className="grid gap-1.5"><label htmlFor="alert-channel" className="text-sm font-medium">Send to</label>
              <select id="alert-channel" value={target?.id ?? ""} onChange={(event) => setChannelId(event.target.value)} className="h-10 rounded-md border border-border bg-surface px-3 text-sm">
                {writable.map((channel) => <option key={channel.id} value={channel.id}>{channel.name}</option>)}
              </select></div>
            <div className="grid gap-1.5"><label htmlFor="alert-note" className="text-sm font-medium">What is happening? <span className="font-normal text-fg-muted">(optional)</span></label>
              <Textarea id="alert-note" rows={2} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Location, number of people, what you need" /></div>
          </>
        )}
        <DialogFooter><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button variant="critical" disabled={!target} onClick={send}><ShieldAlert /> Send alert</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
