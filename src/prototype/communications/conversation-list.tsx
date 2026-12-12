"use client";
import { isMentioned, isSender } from "@/domain/sender";
import { nameOfKey } from "./people";
import * as React from "react";
import { BellOff, Hash, TriangleAlert, Megaphone, MessageSquarePlus, Pin, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { SearchField } from "@/components/ui/search-field";
import { shownText, type Thread } from "@/domain/message-thread";
import { D } from "../store";
import { dayKey, kindIcon } from "./conversation";
import { useChatPrefs, useDrafts } from "./chat-prefs";
import { levelLabels, formatElapsed, kindLabels } from "@/domain/escalation";
import type { OpenEscalation } from "./use-escalations";
import type { Channel } from "@/services/mock/data/ops";

type Filter = "all" | "unread" | "direct" | "groups" | "channels";
const filters: { id: Filter; label: string }[] = [{ id: "all", label: "All" }, { id: "unread", label: "Unread" }, { id: "direct", label: "Direct" }, { id: "groups", label: "Groups" }, { id: "channels", label: "Channels" }];
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
const listTime = (iso: string) => (dayKey(iso) === dayKey(new Date().toISOString()) ? clock(iso) : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" }));

export function previewOf(thread: Thread | undefined) {
  const last = thread?.items.at(-1);
  if (!last) return "No messages yet";
  const you = isSender(last, D.me) ? "You: " : "";
  if (last.withdrawn) return "Message withdrawn";
  if (last.file) return `${you}Shared ${last.file.name}`;
  return `${you}${shownText(last)}`;
}

export function ConversationList({ channels, threads, selectedId, compact, canBroadcast, alertsOn, onToggleAlerts, escalations, onOpen, onDirect, onGroup, onBroadcast, className }: {
  channels: Channel[]; threads: Map<string, Thread>; selectedId?: string; compact: boolean; canBroadcast: boolean; alertsOn: boolean; onToggleAlerts: () => void; escalations: OpenEscalation[];
  onOpen: (id: string) => void; onDirect: () => void; onGroup: () => void; onBroadcast: () => void; className: string;
}) {
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<Filter>("all");
  const prefs = useChatPrefs();
  const draftsRaw = useDrafts();
  const drafts = React.useMemo(() => { try { return JSON.parse(draftsRaw) as Record<string, string>; } catch { return {}; } }, [draftsRaw]);
  const needle = query.trim().toLowerCase();

  const rows = channels.map((channel) => {
    const thread = threads.get(channel.id);
    const last = thread?.items.at(-1);
    const hit = needle ? thread?.items.findLast((message) => !message.withdrawn && (shownText(message).toLowerCase().includes(needle) || message.file?.name.toLowerCase().includes(needle))) : undefined;
    const mention = channel.unread > 0 && Boolean(thread?.items.slice(-channel.unread).some((message) => !isSender(message, D.me) && isMentioned(message, D.me)));
    const urgent = channel.unread > 0 && Boolean(thread?.items.slice(-channel.unread).some((message) => !isSender(message, D.me) && (message.kind === "alert" || message.priority === "critical")));
    return { channel, thread, last, hit, mention, urgent, pinned: prefs.pinned.includes(channel.id), muted: prefs.muted.includes(channel.id) };
  })
    .filter((row) => (filter === "all" ? true : filter === "unread" ? row.channel.unread > 0 : filter === "direct" ? row.channel.kind === "direct" : filter === "groups" ? row.channel.kind === "group" : row.channel.kind !== "direct" && row.channel.kind !== "group"))
    .filter((row) => !needle || row.channel.name.toLowerCase().includes(needle) || row.hit)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || (b.last?.at ?? "").localeCompare(a.last?.at ?? "") || a.channel.name.localeCompare(b.channel.name));

  const grouped = !needle && filter === "all";
  const isChat = (row: (typeof rows)[number]) => row.channel.kind === "direct" || row.channel.kind === "group";
  const sections = grouped
    ? [{ id: "pinned", title: "Pinned", rows: rows.filter((row) => row.pinned) }, { id: "channels", title: "Channels", rows: rows.filter((row) => !row.pinned && !isChat(row)) }, { id: "chats", title: "Chats", rows: rows.filter((row) => !row.pinned && isChat(row)) }].filter((section) => section.rows.length)
    : [{ id: "all", title: "", rows }];
  const unreadTotal = channels.reduce((total, channel) => total + (prefs.muted.includes(channel.id) ? 0 : channel.unread), 0);

  return (
    <aside className={cn("min-h-0 flex-col border-r border-border bg-surface", className)}>
      {escalations.length > 0 && (
        <div className="border-b border-border">
          <div role="alert" className={cn("flex items-center gap-2 px-3 py-2 text-xs font-bold uppercase tracking-wide", escalations.some((item) => item.state.level >= 2) ? "bg-critical text-white" : "bg-warning-subtle text-fg")}><TriangleAlert className="size-4" />{escalations.length} waiting for a response</div>
          {escalations.slice(0, 3).map(({ message, channel, state }) => (
            <button key={message.id} type="button" onClick={() => onOpen(channel.id)} className="flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left text-xs hover:bg-surface-hover">
              <span className="font-semibold">{kindLabels[state.kind]} · {channel.name}</span>
              <span className="text-fg-muted">{formatElapsed(state.elapsedSec)} · {levelLabels[state.level]}{state.missing.length ? ` · waiting for ${state.missing.slice(0, 2).map(nameOfKey).join(", ")}${state.missing.length > 2 ? "…" : ""}` : ""}</span>
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-2 border-b border-border p-3">
        <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Chat{unreadTotal > 0 && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 align-middle text-2xs font-semibold text-white">{unreadTotal}</span>}</h2>
          <div className="flex gap-1">
            {canBroadcast && <Button size="icon-sm" variant="ghost" aria-label="New broadcast" title="New broadcast" onClick={onBroadcast}><Megaphone /></Button>}
            <Button size="icon-sm" variant="ghost" aria-label="New direct message" title="New direct message" onClick={onDirect}><MessageSquarePlus /></Button>
            <Button size="icon-sm" variant="ghost" aria-label="New group" title="New group" onClick={onGroup}><UserPlus /></Button>
          </div></div>
        <SearchField value={query} onValueChange={setQuery} placeholder="Search conversations and messages" aria-label="Search conversations and messages" />
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Filter conversations">
          {filters.map((item) => <button key={item.id} type="button" role="tab" aria-selected={filter === item.id} onClick={() => setFilter(item.id)} className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-medium", filter === item.id ? "bg-primary text-white" : "bg-surface-sunken text-fg-secondary hover:bg-surface-hover")}>{item.label}</button>)}
        </div>
        {typeof Notification !== "undefined" && Notification.permission !== "denied" && (
          <button type="button" onClick={onToggleAlerts} className="text-left text-xs font-medium text-primary">{alertsOn ? "Desktop alerts are on. Turn off" : "Turn on desktop alerts for new messages"}</button>
        )}
      </div>
      <nav aria-label="Conversations" className="min-h-0 flex-1 overflow-y-auto">
        {rows.length === 0 && <p className="p-4 text-sm text-fg-muted">{needle ? `Nothing matches \u201c${query}\u201d.` : filter === "unread" ? "You are all caught up." : "No conversations here yet."}</p>}
        {(() => {
        const renderRow = ({ channel: item, thread, last, hit, mention, urgent, pinned, muted }: (typeof rows)[number]) => {
          const Icon = item.incident ? Hash : kindIcon[item.kind];
          const active = selectedId === item.id;
          const draft = drafts[item.id];
          const unread = item.unread > 0;
          return (
            <button key={item.id} type="button" onClick={() => onOpen(item.id)} aria-current={active ? "true" : undefined}
              className={cn("flex w-full items-center gap-3 border-l-2 px-3 py-2.5 text-left transition-colors", active ? "border-primary bg-primary-subtle" : "border-transparent hover:bg-surface-hover")}>
              {item.kind === "direct" ? <Avatar name={item.name} size={40} /> : <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-sunken text-fg-secondary"><Icon className="size-5" /></span>}
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={cn("flex min-w-0 items-center gap-1 truncate text-sm", unread ? "font-semibold" : "font-medium")}><span className="truncate">{item.name}</span>{pinned && <Pin className="size-3 shrink-0 text-fg-muted" aria-label="Pinned" />}{muted && <BellOff className="size-3 shrink-0 text-fg-muted" aria-label="Muted" />}</span>
                  {last && <span className={cn("shrink-0 text-2xs", unread && !muted ? "font-semibold text-primary" : "text-fg-muted")}>{listTime(last.at)}</span>}
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span className={cn("truncate text-xs", unread && !muted ? "text-fg" : "text-fg-muted")}>
                    {draft && !active ? <><span className="font-semibold text-critical-text">Draft: </span>{draft}</> : hit ? `${hit.from}: ${shownText(hit)}` : previewOf(thread)}
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    {mention && <span className="grid size-5 place-items-center rounded-full bg-warning text-2xs font-bold text-fg" aria-label="You were mentioned">@</span>}
                    {unread && (urgent || !muted) && <span className={cn("grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-2xs font-semibold text-white", urgent ? "bg-critical" : muted ? "bg-fg-muted" : "bg-primary")} aria-label={`${item.unread} unread`}>{item.unread}</span>}
                  </span>
                </span>
              </span>
            </button>
          );
        };
          return sections.map((section) => (
            <div key={section.id}>
              {section.title && <h3 className="px-3 pb-1 pt-3 text-2xs font-bold uppercase tracking-wide text-fg-muted">{section.title}</h3>}
              {section.rows.map(renderRow)}
            </div>
          ));
        })()}
      </nav>
    </aside>
  );
}
