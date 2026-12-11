"use client";
import * as React from "react";
import {
  ArrowLeft, ArrowUpRight, Building2, Check, CheckCheck, FileText, Hash, Link2, Lock, Megaphone, MessageSquarePlus, Paperclip, Radio, Send, ShieldAlert, TriangleAlert, User, UserPlus, Users, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { SearchField } from "@/components/ui/search-field";
import { EmptyState } from "@/components/patterns/states";
import { Ref } from "@/components/ui/ref";
import { toast } from "@/components/ui/toast";
import { services, dataSource } from "@/services";
import { useOpero, D } from "../store";
import { DirectDialog } from "./direct-dialog";
import { GroupDialog } from "./group-dialog";
import { BroadcastDialog, EmergencyDialog } from "./broadcast-dialog";
import { makeMessage, priorityLabel, quickReplies } from "./compose";
import { AttachmentCard, FilePreviewDialog, formatBytes, hasFile } from "./file-preview";
import type { Channel, Message, MessagePriority } from "@/services/mock/data/ops";

const LONDON = "Europe/London";
const allowedTypes = ["application/pdf", "text/plain", "image/png", "image/jpeg"];
const maxBytes = 10 * 1024 * 1024;
const kindIcon = { direct: User, group: Users, site: Building2, regional: Radio, announcement: Megaphone } as const;

const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: LONDON });
function dayLabel(iso: string) {
  const key = dayKey(iso);
  const now = new Date();
  if (key === dayKey(now.toISOString())) return "Today";
  if (key === dayKey(new Date(now.getTime() - 86_400_000).toISOString())) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: LONDON });
}
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: LONDON });
function listTime(iso: string) {
  return dayKey(iso) === dayKey(new Date().toISOString()) ? clock(iso) : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: LONDON });
}
function previewText(message?: Message) {
  if (!message) return "No messages yet";
  if (message.file) return `${message.from === D.me.name ? "You: " : ""}Shared ${message.file.name}`;
  return `${message.from === D.me.name ? "You: " : ""}${message.text}`;
}

function fileProblem(file: File) {
  const type = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "");
  if (!allowedTypes.includes(type)) return "Choose a PDF, text file, PNG or JPEG.";
  if (file.size < 1) return "That file is empty.";
  if (file.size > maxBytes) return "Files can be up to 10 MB.";
  return null;
}

/** Teams and WhatsApp style conversations: list, chat, composer and file previews. One component serves portal, mobile and command. */
export function ChatWorkspace({ compact = false, className, initialId, onExit }: { compact?: boolean; className?: string; initialId?: string; onExit?: () => void }) {
  const s = useOpero();
  const [selected, setSelected] = React.useState(initialId ?? "");
  const [showChat, setShowChat] = React.useState(Boolean(initialId));
  const [query, setQuery] = React.useState("");
  const [directOpen, setDirectOpen] = React.useState(false);
  const [groupOpen, setGroupOpen] = React.useState(false);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [details, setDetails] = React.useState(false);
  const [broadcastOpen, setBroadcastOpen] = React.useState(false);
  const [alertOpen, setAlertOpen] = React.useState(false);
  const canSupervise = s.can("ops.supervise") || s.can("command");
  const channels = D.channels.filter((channel) => !channel.restricted || canSupervise);
  const channel = channels.find((item) => item.id === selected) ?? (compact ? undefined : channels[0]);

  const byChannel = React.useMemo(() => {
    const map = new Map<string, Message[]>();
    for (const message of s.messages) { const list = map.get(message.channel); if (list) list.push(message); else map.set(message.channel, [message]); }
    for (const list of map.values()) list.sort((a, b) => a.at.localeCompare(b.at));
    return map;
  }, [s.messages]);

  const needle = query.trim().toLowerCase();
  const rows = channels
    .map((item) => ({ channel: item, last: byChannel.get(item.id)?.at(-1), hit: needle ? byChannel.get(item.id)?.findLast((message) => message.text.toLowerCase().includes(needle) || message.file?.name.toLowerCase().includes(needle)) : undefined }))
    .filter((row) => !needle || row.channel.name.toLowerCase().includes(needle) || row.hit)
    .sort((a, b) => (b.last?.at ?? "").localeCompare(a.last?.at ?? "") || a.channel.name.localeCompare(b.channel.name));

  const open = (id: string) => { setSelected(id); setShowChat(true); };
  React.useEffect(() => { if (channel && (showChat || !compact) && !document.hidden) void s.markChannelRead(channel); }, [channel?.id, channel?.unread, channel?.readThrough, showChat, s.markChannelRead]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!channels.length) {
    return (
      <div className={cn("grid h-full place-items-center", className)}>
        <EmptyState title="No conversations yet" body="Start a direct message or a group, or ask an administrator to create a channel."
          action={<div className="flex gap-2"><Button onClick={() => setDirectOpen(true)}>New message</Button><Button variant="secondary" onClick={() => setGroupOpen(true)}>New group</Button></div>} />
        <DirectDialog open={directOpen} onOpenChange={setDirectOpen} onCreated={(created) => open(created.id)} />
        <GroupDialog open={groupOpen} onOpenChange={setGroupOpen} onCreated={(created) => open(created.id)} />
      </div>
    );
  }

  const list = (
    <aside className={cn("min-h-0 flex-col border-r border-border bg-surface", compact ? (showChat ? "hidden" : "flex w-full") : cn(showChat ? "hidden md:flex" : "flex", "w-full md:w-[320px] md:shrink-0"))}>
      <div className="grid gap-2 border-b border-border p-3">
        <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Chat</h2>
          <div className="flex gap-1">{canSupervise && <Button size="icon-sm" variant="ghost" aria-label="New broadcast" onClick={() => setBroadcastOpen(true)}><Megaphone /></Button>}<Button size="icon-sm" variant="ghost" aria-label="New direct message" onClick={() => setDirectOpen(true)}><MessageSquarePlus /></Button><Button size="icon-sm" variant="ghost" aria-label="New group" onClick={() => setGroupOpen(true)}><UserPlus /></Button></div></div>
        <SearchField value={query} onValueChange={setQuery} placeholder="Search conversations and messages" aria-label="Search conversations and messages" />
      </div>
      <nav aria-label="Conversations" className="min-h-0 flex-1 overflow-y-auto">
        {rows.length === 0 && <p className="p-4 text-sm text-fg-muted">Nothing matches &ldquo;{query}&rdquo;.</p>}
        {rows.map(({ channel: item, last, hit }) => {
          const Icon = item.incident ? Hash : kindIcon[item.kind];
          const active = channel?.id === item.id && (showChat || !compact);
          return (
            <button key={item.id} type="button" onClick={() => open(item.id)} aria-current={active ? "true" : undefined}
              className={cn("flex w-full items-center gap-3 border-l-2 px-3 py-2.5 text-left transition-colors", active ? "border-primary bg-primary-subtle" : "border-transparent hover:bg-surface-hover")}>
              {item.kind === "direct" ? <Avatar name={item.name} size={40} /> : <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-sunken text-fg-secondary"><Icon className="size-5" /></span>}
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2"><span className={cn("truncate text-sm", item.unread > 0 ? "font-semibold" : "font-medium")}>{item.name}</span>{last && <span className={cn("shrink-0 text-2xs", item.unread > 0 ? "font-semibold text-primary" : "text-fg-muted")}>{listTime(last.at)}</span>}</span>
                <span className="flex items-center justify-between gap-2"><span className={cn("truncate text-xs", item.unread > 0 ? "text-fg" : "text-fg-muted")}>{hit ? `${hit.from}: ${hit.text}` : previewText(last)}</span>
                  {item.unread > 0 && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-2xs font-semibold text-white" aria-label={`${item.unread} unread`}>{item.unread}</span>}</span>
              </span>
            </button>
          );
        })}
      </nav>
    </aside>
  );

  return (
    <div className={cn("flex h-full min-h-0 bg-background", className)}>
      <DirectDialog open={directOpen} onOpenChange={setDirectOpen} onCreated={(created) => open(created.id)} />
      <GroupDialog open={groupOpen} onOpenChange={setGroupOpen} onCreated={(created) => open(created.id)} />
      <BroadcastDialog open={broadcastOpen} onOpenChange={setBroadcastOpen} channels={channels} onSent={open} />
      <EmergencyDialog open={alertOpen} onOpenChange={setAlertOpen} channels={channels} defaultChannel={channel?.id} onSent={open} />
      {list}
      {channel && (compact ? showChat : true) && (
        <Conversation key={channel.id} channel={channel} messages={byChannel.get(channel.id) ?? []} backButton={compact || !showChat ? compact : true} onBackClick={() => { if (onExit) onExit(); else setShowChat(false); }}
          className={!compact && !showChat ? "hidden md:flex" : undefined}
          details={details} onToggleDetails={() => setDetails((value) => !value)} onPreview={setPreview} previewId={preview} onAlert={() => setAlertOpen(true)} />
      )}
    </div>
  );
}

function Conversation({ channel, messages, backButton, className, onBackClick, details, onToggleDetails, onPreview, previewId, onAlert }: {
  channel: Channel; messages: Message[]; backButton: boolean; className?: string; onBackClick: () => void; details: boolean; onToggleDetails: () => void; onPreview: (id: string | null) => void; previewId: string | null; onAlert: () => void;
}) {
  const s = useOpero();
  const scroller = React.useRef<HTMLDivElement>(null);
  const [text, setText] = React.useState("");
  const [pending, setPending] = React.useState<File | null>(null);
  const [sending, setSending] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [priority, setPriority] = React.useState<MessagePriority>("normal");
  const [linked, setLinked] = React.useState<string>("");
  const fileInput = React.useRef<HTMLInputElement>(null);
  const requestId = React.useRef<string | null>(null);
  const blocked = channel.kind === "announcement" && !s.can("ops.supervise") && !s.can("command");
  const files = React.useMemo(() => messages.filter(hasFile), [messages]);
  const stickToBottom = React.useRef(true);
  const lastId = messages.at(-1)?.id;

  React.useEffect(() => { const node = scroller.current; if (node && stickToBottom.current) node.scrollTop = node.scrollHeight; }, [lastId, channel.id]);
  const onScroll = () => { const node = scroller.current; if (node) stickToBottom.current = node.scrollHeight - node.scrollTop - node.clientHeight < 120; };

  const pick = (file: File | undefined | null) => {
    if (!file || blocked) return;
    const problem = fileProblem(file);
    if (problem) { toast({ tone: "warning", title: "File not added", description: problem }); return; }
    requestId.current = null;
    setPending(file);
  };

  const sendText = () => {
    const body = text.trim();
    if (!body || blocked) return;
    stickToBottom.current = true;
    s.setMessages((all) => [...all, makeMessage({ channel: channel.id, text: body, priority, incident: linked || undefined })]);
    setText("");
    setPriority("normal");
    setLinked("");
  };

  const sendFile = async () => {
    if (!pending || sending) return;
    if (dataSource === "api" && (!s.backendIdentity || !s.online)) { toast({ tone: "warning", title: "You are offline", description: "Connect to send files." }); return; }
    const id = requestId.current ?? crypto.randomUUID();
    requestId.current = id;
    setSending(true);
    try {
      if (dataSource === "api") {
        const expected = s.beginMessageRefresh();
        if (!expected) { toast({ tone: "warning", title: "Messages are still syncing", description: "Wait for pending messages to finish before sending a file." }); return; }
        const message = await services.communications.uploadFile(pending, channel.id, id, s.backendIdentity!);
        s.finishMessageRefresh(expected, [...expected.filter((item) => item.id !== message.id), message]);
      } else {
        const message = await services.communications.uploadFile(pending, channel.id, id, "demo");
        s.setMessages((all) => [...all, message]);
      }
      stickToBottom.current = true;
      setPending(null);
      requestId.current = null;
    } catch (error) {
      toast({ tone: "critical", title: "File not confirmed", description: error instanceof Error ? error.message : "Retry with the same file." });
    } finally { setSending(false); }
  };

  const submit = () => { if (pending) { void sendFile(); return; } sendText(); };
  const Icon = channel.incident ? Hash : kindIcon[channel.kind];
  const compactBack = className ? "md:hidden" : undefined;

  let previous: Message | undefined;
  const items: React.ReactNode[] = [];
  for (const message of messages) {
    const mine = message.from === D.me.name;
    const newDay = !previous || dayKey(previous.at) !== dayKey(message.at);
    const grouped = !newDay && previous?.from === message.from && new Date(message.at).getTime() - new Date(previous.at).getTime() < 5 * 60_000;
    if (newDay) items.push(<div key={"day-" + message.id} className="sticky top-1 z-10 my-3 flex justify-center"><span className="rounded-full bg-surface px-3 py-1 text-2xs font-medium text-fg-muted shadow-sm ring-1 ring-border">{dayLabel(message.at)}</span></div>);
    const acked = message.ack?.by.includes(D.me.name);
    items.push(
      <div key={message.id} className={cn("flex gap-2", mine ? "justify-end" : "justify-start", grouped ? "mt-0.5" : "mt-3")}>
        {!mine && (grouped ? <span className="w-8 shrink-0" /> : <Avatar name={message.from} size={32} className="mt-5" />)}
        <div className={cn("grid max-w-[85%] gap-0.5 sm:max-w-[70%]", mine ? "justify-items-end" : "justify-items-start")}>
          {!grouped && !mine && <span className="px-1 text-xs font-semibold text-fg-secondary">{message.from}</span>}
          {message.file && <AttachmentCard message={message as Message & { file: NonNullable<Message["file"]> }} onOpen={onPreview} />}
          {(!message.file || (message.text && message.text !== "Shared a file")) && (() => {
            const urgent = message.priority === "urgent", critical = message.priority === "critical" || message.kind === "alert";
            return (
              <div className={cn("whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm leading-snug",
                critical ? "rounded-bl-md border-2 border-critical bg-critical-subtle text-critical-subtle-foreground" : urgent ? "rounded-bl-md border-2 border-warning bg-warning-subtle text-fg"
                : mine ? "rounded-br-md bg-primary text-white" : "rounded-bl-md bg-surface text-fg ring-1 ring-border")}>
                {(message.kind && message.kind !== "message" || message.priority && message.priority !== "normal") && (
                  <span className="mb-1 flex items-center gap-1.5 text-2xs font-bold uppercase tracking-wide">
                    {message.kind === "alert" ? <ShieldAlert className="size-3.5" /> : message.kind === "broadcast" || message.kind === "checkin" ? <Megaphone className="size-3.5" /> : <TriangleAlert className="size-3.5" />}
                    {message.kind === "alert" ? "Emergency alert" : message.kind === "checkin" ? "Check-in request" : message.kind === "broadcast" ? "Broadcast" : ""}{message.kind && message.kind !== "message" && message.priority && message.priority !== "normal" ? " · " : ""}{message.priority && message.priority !== "normal" ? priorityLabel[message.priority] : ""}
                  </span>
                )}
                {message.text}
                {message.attachment && <span className={cn("mt-1.5 flex items-center gap-1.5 rounded-md px-2 py-1 text-xs", mine && !critical && !urgent ? "bg-white/15" : "bg-surface-sunken")}><Paperclip className="size-3.5" /><Ref>{message.attachment}</Ref></span>}
                {message.incident && <button type="button" onClick={() => { if (s.surface === "mobile") s.nav.push("incidents"); else s.setPortalSection("Incidents"); }} className={cn("mt-1.5 flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium", mine && !critical && !urgent ? "bg-white/15" : "bg-surface-sunken text-fg")}><Link2 className="size-3.5" /><Ref>{message.incident}</Ref></button>}
              </div>
            );
          })()}
          {message.ack?.required && (
            <div className="flex flex-wrap items-center gap-2 px-1 text-xs text-fg-muted">
              {acked ? <Badge tone="success"><Check /> {message.kind === "checkin" ? "You confirmed" : "Acknowledged"}</Badge> : !mine && <Button size="sm" variant={message.kind === "checkin" ? "primary" : "secondary"} onClick={() => s.setMessages((all) => all.map((item) => (item.id === message.id && item.ack ? { ...item, ack: { required: true, by: [...item.ack.by, D.me.name] } } : item)))}>{message.kind === "checkin" ? "I'm safe" : "Acknowledge"}</Button>}
              <span title={message.ack.by.join(", ") || "Nobody yet"}>{message.ack.by.length ? `${message.ack.by.length} acknowledged` : "No acknowledgements yet"}{message.ack.by.length ? `: ${message.ack.by.slice(0, 3).join(", ")}${message.ack.by.length > 3 ? ` +${message.ack.by.length - 3}` : ""}` : ""}</span>
            </div>
          )}
          <span className="flex items-center gap-1 px-1 text-2xs text-fg-muted">{clock(message.at)}{mine && <CheckCheck className="size-3.5 text-primary" aria-label="Sent" />}</span>
        </div>
      </div>,
    );
    previous = message;
  }

  const access = channel.kind === "direct" ? "Only the two participants can read this conversation."
    : channel.kind === "group" && channel.participantIds ? "Only the selected participants can read this group."
    : channel.kind === "site" && channel.siteId ? "Available to members assigned to this site."
    : channel.kind === "site" ? "This older channel is organisation-wide."
    : channel.restricted ? "Supervisors and command roles only." : "Available to everyone in your organisation.";

  return (
    <section className={cn("flex min-h-0 min-w-0 flex-1 flex-col", className)}
      onDragOver={(event) => { if (!blocked && event.dataTransfer.types.includes("Files")) { event.preventDefault(); setDragging(true); } }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }}
      onDrop={(event) => { event.preventDefault(); setDragging(false); pick(event.dataTransfer.files[0]); }}>
      <header className="flex items-center gap-2 border-b border-border bg-surface px-3 py-2.5">
        {backButton && <Button size="icon-sm" variant="ghost" className={compactBack} aria-label="Back to conversations" onClick={onBackClick}><ArrowLeft /></Button>}
        {channel.kind === "direct" ? <Avatar name={channel.name} size={36} /> : <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-sunken text-fg-secondary"><Icon className="size-5" /></span>}
        <div className="min-w-0 flex-1"><h2 className="truncate text-sm font-semibold">{channel.name}</h2><p className="flex items-center gap-1.5 truncate text-xs text-fg-muted">{channel.restricted && <Lock className="size-3" />}{channel.incident ? <>Incident channel · <Ref>{channel.incident}</Ref></> : channel.kind === "announcement" ? "Announcements · acknowledgement may be required" : channel.kind}</p></div>
        {channel.incident && <Button size="sm" variant="secondary" className="hidden sm:inline-flex" onClick={() => s.setPortalSection("Incidents")}><ArrowUpRight /> Incident</Button>}
        <Button size="icon-sm" variant="ghost" aria-label="Send emergency alert" title="Send emergency alert" className="text-critical hover:bg-critical-subtle" onClick={onAlert}><ShieldAlert /></Button>
        <Button size="sm" variant={details ? "secondary" : "ghost"} aria-pressed={details} onClick={onToggleDetails}><FileText /><span className="hidden sm:inline">Files{files.length ? ` (${files.length})` : ""}</span></Button>
      </header>
      <div className="relative flex min-h-0 flex-1">
        <div className="relative flex min-w-0 flex-1 flex-col">
          <div ref={scroller} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto bg-surface-sunken px-3 pb-3 sm:px-5" role="log" aria-live="polite" aria-label={`Messages in ${channel.name}`}>
            {messages.length === 0 ? <div className="grid h-full place-items-center text-center text-sm text-fg-muted"><p>No messages yet.<br />Say hello to start the conversation.</p></div> : items}
          </div>
          {dragging && <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center border-2 border-dashed border-primary bg-primary/10 text-sm font-semibold text-primary">Drop a file to share it</div>}
          <div className="border-t border-border bg-surface p-3">
            {pending && (
              <div className="mb-2 flex items-center gap-3 rounded-lg border border-border bg-surface-sunken p-2">
                <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-subtle text-primary-subtle-foreground"><FileText className="size-5" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{pending.name}</span><span className="text-xs text-fg-muted">{formatBytes(pending.size)} · ready to send</span></span>
                <Button size="icon-sm" variant="ghost" aria-label="Remove file" disabled={sending} onClick={() => { setPending(null); requestId.current = null; }}><X /></Button>
              </div>
            )}
            {!blocked && (
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                {quickReplies.map((reply) => <button key={reply} type="button" onClick={() => s.setMessages((all) => [...all, makeMessage({ channel: channel.id, text: reply, kind: "status" })])} className="rounded-full border border-border px-2.5 py-1 text-xs font-medium text-fg-secondary hover:bg-surface-hover">{reply}</button>)}
                <span className="mx-1 hidden h-4 w-px bg-border sm:block" />
                <button type="button" aria-label={`Priority: ${priorityLabel[priority]}. Change`} onClick={() => setPriority((value) => (value === "normal" ? "urgent" : value === "urgent" ? "critical" : "normal"))}
                  className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium", priority === "critical" ? "border-critical bg-critical-subtle text-critical-subtle-foreground" : priority === "urgent" ? "border-warning bg-warning-subtle text-warning-text" : "border-border text-fg-secondary hover:bg-surface-hover")}><TriangleAlert className="size-3.5" />{priorityLabel[priority]}</button>
                {s.incidents.length > 0 && (
                  <label className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs text-fg-secondary"><Link2 className="size-3.5" /><span className="sr-only">Link an incident</span>
                    <select value={linked} onChange={(event) => setLinked(event.target.value)} className="max-w-36 bg-transparent text-xs outline-none"><option value="">Link incident</option>{s.incidents.filter((item) => item.status !== "closed").slice(0, 30).map((item) => <option key={item.id} value={item.ref}>{item.ref}</option>)}</select></label>
                )}
              </div>
            )}
            {blocked ? <p className="rounded-md bg-surface-sunken p-2.5 text-center text-sm text-fg-muted">Only supervisors and command roles can post in announcements.</p> : (
              <div className="flex items-end gap-1.5 rounded-xl border border-border bg-surface p-1.5 focus-within:border-primary">
                <input ref={fileInput} type="file" hidden accept=".pdf,.txt,.png,.jpg,.jpeg,application/pdf,text/plain,image/png,image/jpeg" onChange={(event) => { pick(event.target.files?.[0]); event.target.value = ""; }} />
                <Button size="icon" variant="ghost" aria-label="Attach a file" onClick={() => fileInput.current?.click()}><Paperclip /></Button>
                <Textarea rows={1} value={text} onChange={(event) => setText(event.target.value)} placeholder={pending ? "Add a file, or send it now" : `Message ${channel.name}`} aria-label={`Message ${channel.name}`}
                  onPaste={(event) => { const file = Array.from(event.clipboardData.files)[0]; if (file) { event.preventDefault(); pick(file); } }}
                  onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); submit(); } }}
                  className="max-h-32 min-h-10 flex-1 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0" />
                <Button size="icon" aria-label="Send" loading={sending} disabled={pending ? false : !text.trim()} onClick={submit}><Send /></Button>
              </div>
            )}
            {s.sync.some((item) => item.id === "messages") && <p className="mt-1 text-xs text-warning-text">Messages are waiting to sync. Check Sync for details.</p>}
            <p className="mt-1.5 hidden text-2xs text-fg-muted sm:block">Enter to send, Shift+Enter for a new line. Messages are retained under your organisation&apos;s communications policy and may be disclosed in investigations.</p>
          </div>
        </div>
        {details && (
          <aside className="absolute inset-y-0 right-0 z-30 flex w-72 max-w-full flex-col gap-3 overflow-y-auto border-l border-border bg-surface p-4 shadow-overlay lg:static lg:shadow-none">
            <div className="flex items-center justify-between"><p className="text-sm font-semibold">Details</p><Button size="icon-sm" variant="ghost" aria-label="Close details" onClick={onToggleDetails}><X /></Button></div>
            <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Access</p><p className="text-sm text-fg-secondary">{access}</p>
            <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Shared files</p>
            {files.length === 0 ? <p className="text-sm text-fg-muted">No files shared yet. Drag a file into the chat to share it.</p> : files.slice().reverse().map((message) => (
              <button key={message.id} type="button" onClick={() => onPreview(message.id)} className="flex items-center gap-2 rounded-md border border-border p-2 text-left hover:bg-surface-hover">
                <FileText className="size-4 shrink-0 text-fg-muted" /><span className="min-w-0"><span className="block truncate text-sm font-medium">{message.file.name}</span><span className="text-xs text-fg-muted">{formatBytes(message.file.size)} · {message.from}</span></span>
              </button>
            ))}
          </aside>
        )}
      </div>
      <FilePreviewDialog files={files} openId={previewId && files.some((item) => item.id === previewId) ? previewId : null} onClose={() => onPreview(null)} onChange={onPreview} />
    </section>
  );
}
