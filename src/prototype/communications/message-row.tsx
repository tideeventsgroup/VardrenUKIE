"use client";
import { isMentioned, isSender } from "@/domain/sender";
import { nameOfKey } from "./people";
import * as React from "react";
import { Ban, Building2, Check, Copy, Eye, Link2, Megaphone, MoreHorizontal, Paperclip, Pencil, Pin, PinOff, Reply, ShieldAlert, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Ref } from "@/components/ui/ref";
import { Tooltip } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { isEditable, isWithdrawable, shownText, type ThreadMessage } from "@/domain/message-thread";
import { levelLabels, formatElapsed, type EscalationState } from "@/domain/escalation";
import { D } from "../store";
import { priorityLabel, reactionEmoji } from "./compose";
import { RichText } from "./rich-text";
import { AttachmentCard } from "./file-preview";
import type { Message } from "@/services/mock/data/ops";

export const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
const fullTime = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "full", timeStyle: "medium", timeZone: "Europe/London" });

export type RowActions = {
  onReply: (message: ThreadMessage) => void;
  onReact: (message: ThreadMessage, emoji: string) => void;
  onEdit: (message: ThreadMessage) => void;
  onWithdraw: (message: ThreadMessage) => void;
  onPin: (message: ThreadMessage) => void;
  onShare: (message: ThreadMessage) => void;
  onAck: (message: ThreadMessage) => void;
  onJump: (id: string) => void;
  onPreview: (id: string) => void;
  onOpenIncident: () => void;
};

export function MessageRow({ message, grouped, quoted, mentionNames, canPin, canShare, canSeeOriginal, search, flash, escalation, actions }: {
  message: ThreadMessage; grouped: boolean; quoted?: ThreadMessage; mentionNames: string[]; canPin: boolean; canShare: boolean; canSeeOriginal: boolean; search: string; flash: boolean; escalation?: EscalationState | null; actions: RowActions;
}) {
  const mine = isSender(message, D.me);
  const [tools, setTools] = React.useState(false);
  const [original, setOriginal] = React.useState(false);
  const urgent = message.priority === "urgent", critical = message.priority === "critical" || message.kind === "alert";
  const acked = message.ack?.by.includes(D.me.id);
  const text = shownText(message);
  const hasNote = message.file && message.text !== "Shared a file" && message.text.trim() !== "";
  const editable = mine && isEditable(message) && !message.withdrawn;
  const withdrawable = mine && isWithdrawable(message) && !message.withdrawn;
  const names = mentionNames.concat(message.mentions ?? []);
  const mentionsMe = isMentioned(message, D.me) && !mine;
  const label = message.kind === "client" ? "Client request" : message.kind === "alert" ? "Emergency alert" : message.kind === "checkin" ? "Check-in request" : message.kind === "broadcast" ? "Broadcast" : "";

  if (message.withdrawn) {
    return (
      <div id={"msg-" + message.id} className={cn("flex gap-3 px-2", grouped ? "mt-0.5" : "mt-3")}>
        <span className="w-8 shrink-0" />
        <div className="grid min-w-0 gap-1">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-border px-3.5 py-2 text-sm text-fg-muted"><Ban className="size-4" />{mine ? "You withdrew this message" : `${message.from} withdrew this message`} · {clock(message.withdrawn.at)}</span>
          {canSeeOriginal && <button type="button" onClick={() => setOriginal((value) => !value)} className="inline-flex items-center gap-1 px-1 text-xs font-medium text-primary"><Eye className="size-3.5" />{original ? "Hide original" : "View original (supervisors)"}</button>}
          {canSeeOriginal && original && <p className="whitespace-pre-wrap break-words rounded-lg bg-surface-sunken p-2.5 text-sm text-fg-secondary">{message.text}</p>}
        </div>
      </div>
    );
  }

  const bubble = cn("max-w-[min(100%,44rem)] whitespace-pre-wrap break-words rounded-md px-3 py-2 text-sm leading-snug",
    critical ? "border-l-4 border-critical bg-critical-subtle text-critical-subtle-foreground" : urgent ? "border-l-4 border-warning bg-warning-subtle text-fg"
      : mine ? "bg-primary-subtle text-fg" : "bg-surface text-fg ring-1 ring-border",
    mentionsMe && !critical && !urgent && "ring-2 ring-warning", flash && "outline outline-2 outline-offset-2 outline-primary");
  const onTint = false;

  return (
    <div id={"msg-" + message.id} className={cn("group relative flex gap-3 rounded-md px-2 py-0.5 hover:bg-surface/70", grouped ? "mt-0" : "mt-3")}>
      {grouped ? <span className="w-8 shrink-0 pt-1 text-center text-2xs text-fg-muted opacity-0 group-hover:opacity-100" title={fullTime(message.at)}>{clock(message.at)}</span> : <Avatar name={message.from} size={32} className="mt-0.5" />}
      <div className="grid min-w-0 flex-1 justify-items-start gap-1">
        {!grouped && <span className="flex items-baseline gap-2 px-0.5"><span className="text-sm font-semibold">{mine ? "You" : message.from === D.me.name ? `${message.from} (another account)` : message.from}</span><span className="text-xs text-fg-muted" title={fullTime(message.at)}>{clock(message.at)}</span></span>}
        {message.shared && <span className="inline-flex items-center gap-1 text-2xs font-medium text-fg-muted"><Building2 className="size-3" />Shown on client page</span>}
        {message.pinned && <span className="inline-flex items-center gap-1 text-2xs font-medium text-fg-muted"><Pin className="size-3" />Pinned by {message.pinned.by === D.me.name ? "you" : message.pinned.by}</span>}

        {message.file && <AttachmentCard message={message as Message & { file: NonNullable<Message["file"]> }} onOpen={actions.onPreview} />}
        {(!message.file || hasNote) && (
          <div onClick={() => setTools((value) => !value)} className={bubble}>
            {quoted && (
              <button type="button" onClick={(event) => { event.stopPropagation(); actions.onJump(quoted.id); }} className={cn("mb-1.5 block w-full rounded-lg border-l-4 px-2 py-1 text-left text-xs", onTint ? "border-white/70 bg-white/15" : "border-primary bg-surface-sunken text-fg-secondary")}>
                <span className="block font-semibold">{isSender(quoted, D.me) ? "You" : quoted.from}</span>
                <span className="line-clamp-2 break-words">{quoted.withdrawn ? "Message withdrawn" : quoted.file ? quoted.file.name : shownText(quoted)}</span>
              </button>
            )}
            {message.replyTo && !quoted && <span className={cn("mb-1.5 block rounded-lg border-l-4 px-2 py-1 text-xs", onTint ? "border-white/70 bg-white/15" : "border-border bg-surface-sunken text-fg-muted")}>Earlier message not loaded</span>}
            {(label || message.priority && message.priority !== "normal") && (
              <span className="mb-1 flex items-center gap-1.5 text-2xs font-bold uppercase tracking-wide">
                {message.kind === "alert" ? <ShieldAlert className="size-3.5" /> : message.kind === "client" ? <Building2 className="size-3.5" /> : message.kind === "broadcast" || message.kind === "checkin" ? <Megaphone className="size-3.5" /> : <TriangleAlert className="size-3.5" />}
                {label}{label && message.priority && message.priority !== "normal" ? " · " : ""}{message.priority && message.priority !== "normal" ? priorityLabel[message.priority] : ""}
              </span>
            )}
            <RichText text={hasNote ? message.text : text} mentions={names} me={D.me.name} mine={onTint} highlight={search || undefined} />
            {message.attachment && <span className={cn("mt-1.5 flex items-center gap-1.5 rounded-md px-2 py-1 text-xs", onTint ? "bg-white/15" : "bg-surface-sunken")}><Paperclip className="size-3.5" /><Ref>{message.attachment}</Ref></span>}
            {message.incident && <button type="button" onClick={(event) => { event.stopPropagation(); actions.onOpenIncident(); }} className={cn("mt-1.5 flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium", onTint ? "bg-white/15" : "bg-surface-sunken text-fg")}><Link2 className="size-3.5" /><Ref>{message.incident}</Ref></button>}
          </div>
        )}

        {message.reactions.length > 0 && (
          <div className="flex flex-wrap gap-1 px-1">
            {message.reactions.map((reaction) => {
              const own = reaction.by.includes(D.me.name);
              return (
                <Tooltip key={reaction.emoji} content={reaction.by.map((name) => (name === D.me.name ? "You" : name)).join(", ")}>
                  <button type="button" aria-pressed={own} aria-label={`${reaction.emoji} ${reaction.by.length}. ${own ? "Remove your reaction" : "React"}`} onClick={() => actions.onReact(message, reaction.emoji)}
                    className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs", own ? "border-primary bg-primary-subtle text-primary-subtle-foreground" : "border-border bg-surface hover:bg-surface-hover")}>
                    <span>{reaction.emoji}</span><span className="font-medium">{reaction.by.length}</span>
                  </button>
                </Tooltip>
              );
            })}
          </div>
        )}

        {message.ack?.required && (
          <div className="flex flex-wrap items-center gap-2 px-1 text-xs text-fg-muted">
            {acked ? <Badge tone="success"><Check /> {message.kind === "checkin" ? "You confirmed" : "Acknowledged"}</Badge> : !mine && <Button size="sm" variant={message.kind === "checkin" ? "primary" : "secondary"} onClick={() => actions.onAck(message)}>{message.kind === "checkin" ? "I'm safe" : "Acknowledge"}</Button>}
            <span title={message.ack.by.map(nameOfKey).join(", ") || "Nobody yet"}>{message.ack.by.length ? `${message.ack.by.length} acknowledged: ${message.ack.by.slice(0, 3).map(nameOfKey).join(", ")}${message.ack.by.length > 3 ? ` +${message.ack.by.length - 3}` : ""}` : "No acknowledgements yet"}</span>
          </div>
        )}
        {escalation && (
          <p role="status" className={cn("flex flex-wrap items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold", escalation.level >= 2 ? "bg-critical text-white" : escalation.level === 1 ? "bg-warning-subtle text-fg ring-1 ring-warning" : "bg-surface-sunken text-fg-secondary")}>
            <TriangleAlert className="size-3.5" />Unanswered {formatElapsed(escalation.elapsedSec)} · {levelLabels[escalation.level]}
            {escalation.missing.length > 0 && <span className="font-normal">· waiting for {escalation.missing.slice(0, 4).map(nameOfKey).join(", ")}{escalation.missing.length > 4 ? ` +${escalation.missing.length - 4}` : ""}</span>}
          </p>
        )}
        {message.edited && <span className="px-0.5 text-2xs text-fg-muted" title={`Edited ${fullTime(message.edited.at)}`}>Edited</span>}
      </div>
        <div className={cn("absolute -top-5 z-20 flex items-center gap-0.5 sm:-top-3 rounded-lg border border-border bg-surface p-0.5 shadow-overlay transition-opacity", "right-2", tools ? "opacity-100" : "pointer-events-none opacity-0 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100")}>
          {reactionEmoji.map((emoji) => <button key={emoji} type="button" aria-label={`React ${emoji}`} onClick={() => { actions.onReact(message, emoji); setTools(false); }} className="grid size-9 place-items-center rounded text-base hover:bg-surface-hover sm:size-7">{emoji}</button>)}
          <Button size="icon-sm" variant="ghost" aria-label="Reply" className="size-9 sm:size-7" onClick={() => { actions.onReply(message); setTools(false); }}><Reply /></Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button size="icon-sm" variant="ghost" aria-label="More actions" className="size-9 sm:size-7"><MoreHorizontal /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => actions.onReply(message)}><Reply /> Reply</DropdownMenuItem>
              {!message.file && <DropdownMenuItem onSelect={() => { void navigator.clipboard?.writeText(text); }}><Copy /> Copy text</DropdownMenuItem>}
              {canPin && <DropdownMenuItem onSelect={() => actions.onPin(message)}>{message.pinned ? <><PinOff /> Unpin</> : <><Pin /> Pin to conversation</>}</DropdownMenuItem>}
              {canShare && !message.file && message.kind !== "client" && <DropdownMenuItem onSelect={() => actions.onShare(message)}><Building2 /> {message.shared ? "Remove from client page" : "Show on client page"}</DropdownMenuItem>}
              {(editable || withdrawable) && <DropdownMenuSeparator />}
              {editable && <DropdownMenuItem onSelect={() => actions.onEdit(message)}><Pencil /> Edit</DropdownMenuItem>}
              {withdrawable && <DropdownMenuItem tone="critical" onSelect={() => actions.onWithdraw(message)}><Ban /> Withdraw</DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
    </div>
  );
}
