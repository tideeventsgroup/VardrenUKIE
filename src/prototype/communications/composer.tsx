"use client";
import * as React from "react";
import { AtSign, Building2, FileText, Link2, Paperclip, Pencil, Reply, Send, Smile, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { toast } from "@/components/ui/toast";
import { services, dataSource } from "@/services";
import { shownText, type ThreadMessage } from "@/domain/message-thread";
import { useVardren, D } from "../store";
import { emojiPalette, makeEvent, makeMessage, priorityLabel, quickReplies } from "./compose";
import { formatBytes } from "./file-preview";
import { usePeople, type Person } from "./people";
import { MentionPicker } from "./mention-picker";
import { readDraft, writeDraft } from "./chat-prefs";
import type { Channel, MessagePriority } from "@/services/mock/data/ops";

const allowedTypes = ["application/pdf", "text/plain", "image/png", "image/jpeg"];
const maxBytes = 10 * 1024 * 1024;
export const maxText = 10000;

function fileProblem(file: File) {
  const type = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "");
  if (!allowedTypes.includes(type)) return "Choose a PDF, text file, PNG or JPEG.";
  if (file.size < 1) return "That file is empty.";
  if (file.size > maxBytes) return "Files can be up to 10 MB.";
  return null;
}

/** Colleagues for @mentions. People in a private chat are limited to its participants. */
function useMentionCandidates(channel: Channel) {
  const people = usePeople();
  return React.useMemo(() => {
    const inChat = channel.participantIds ? people.filter((person) => channel.participantIds!.includes(person.id)) : people;
    return inChat.filter((person) => person.id !== D.me.id).sort((a, b) => a.name.localeCompare(b.name));
  }, [people, channel.participantIds]);
}

export type ComposerHandle = { pick: (file: File | undefined | null) => void; focus: () => void };

export function Composer({ channel, blocked, canShare, replyTo, editing, onClearTarget, onSent, onEditLast, handle }: {
  channel: Channel; blocked: boolean; canShare: boolean; replyTo: ThreadMessage | null; editing: ThreadMessage | null; onClearTarget: () => void; onSent: () => void; onEditLast: () => void; senders: string[]; handle?: React.Ref<ComposerHandle>;
}) {
  const s = useVardren();
  const [text, setText] = React.useState(() => readDraft(channel.id));
  const [pending, setPending] = React.useState<File | null>(null);
  const [sending, setSending] = React.useState(false);
  const [priority, setPriority] = React.useState<MessagePriority>("normal");
  const [linked, setLinked] = React.useState("");
  const [emojiOpen, setEmojiOpen] = React.useState(false);
  const [toClient, setToClient] = React.useState(false);
  const [mentionIndex, setMentionIndex] = React.useState(0);
  const [caret, setCaret] = React.useState(0);
  const input = React.useRef<HTMLTextAreaElement>(null);
  const fileInput = React.useRef<HTMLInputElement>(null);
  const requestId = React.useRef<string | null>(null);
  const candidates = useMentionCandidates(channel);
  const [picked, setPicked] = React.useState<Person[]>([]);
  const [pickerOpen, setPickerOpen] = React.useState(false);

  const pick = React.useCallback((file: File | undefined | null) => {
    if (!file || blocked) return;
    const problem = fileProblem(file);
    if (problem) { toast({ tone: "warning", title: "File not added", description: problem }); return; }
    requestId.current = null;
    setPending(file);
  }, [blocked]);
  React.useImperativeHandle(handle, () => ({ pick, focus: () => input.current?.focus() }), [pick]);

  // Entering edit mode loads the message; leaving it restores the draft.
  const editingId = editing?.id;
  const previousEditing = React.useRef<string | undefined>(undefined);
  React.useEffect(() => {
    const was = previousEditing.current;
    previousEditing.current = editingId;
    if (!editingId && !was) return;
    const value = editingId && editing ? shownText(editing) : readDraft(channel.id);
    queueMicrotask(() => { setText(value); if (editingId) input.current?.focus(); });
  }, [editingId]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (replyTo) input.current?.focus(); }, [replyTo?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!editingId) writeDraft(channel.id, text); }, [text, channel.id, editingId]);
  React.useEffect(() => { const node = input.current; if (node) { node.style.height = "auto"; node.style.height = Math.min(node.scrollHeight, 160) + "px"; } }, [text]);

  const mentionMatch = /(?:^|\s)@([\w'’.-]*(?: [\w'’.-]*)?)$/.exec(text.slice(0, caret));
  const mentionQuery = mentionMatch ? mentionMatch[1].toLowerCase() : null;
  const suggestions = mentionQuery === null ? [] : candidates.filter((person) => person.name.toLowerCase().includes(mentionQuery)).slice(0, 6);
  const showMentions = suggestions.length > 0 && !blocked;
  const remember = (people: Person[]) => setPicked((list) => [...list, ...people.filter((person) => !list.some((item) => item.id === person.id))]);
  const insertPicked = (people: Person[]) => {
    remember(people);
    const at = input.current?.selectionStart ?? text.length;
    const insert = people.map((person) => "@" + person.name).join(" ") + " ";
    setText(text.slice(0, at) + insert + text.slice(at));
    setPickerOpen(false);
    requestAnimationFrame(() => { input.current?.focus(); const position = at + insert.length; input.current?.setSelectionRange(position, position); setCaret(position); });
  };
  const insertMention = (person: Person) => {
    if (!mentionMatch) return;
    remember([person]);
    const name = person.name;
    const start = caret - mentionMatch[1].length - 1;
    const next = text.slice(0, start) + "@" + name + " " + text.slice(caret);
    setText(next);
    const position = start + name.length + 2;
    requestAnimationFrame(() => { input.current?.focus(); input.current?.setSelectionRange(position, position); setCaret(position); });
  };
  const insertEmoji = (emoji: string) => {
    const at = input.current?.selectionStart ?? text.length;
    setText(text.slice(0, at) + emoji + text.slice(at));
    setEmojiOpen(false);
    requestAnimationFrame(() => { input.current?.focus(); input.current?.setSelectionRange(at + emoji.length, at + emoji.length); });
  };

  const mentionsIn = (body: string): Person[] => {
    const found = new Map<string, Person>();
    for (const person of picked) if (body.includes("@" + person.name)) found.set(person.id, person);
    for (const person of candidates) if (!found.has(person.id) && body.includes("@" + person.name) && candidates.filter((item) => item.name === person.name).length === 1) found.set(person.id, person);
    return [...found.values()];
  };

  const sendText = () => {
    const body = text.trim();
    if (!body || blocked) return;
    if (editing) {
      if (body !== shownText(editing).trim()) s.setMessages((all) => [...all, makeEvent({ channel: channel.id, kind: "edit", targetId: editing.id, text: body })]);
      onClearTarget();
      return;
    }
    const mentioned = mentionsIn(body);
    const message = makeMessage({ channel: channel.id, text: body, priority, incident: linked || undefined, replyTo: replyTo?.id, mentions: mentioned.map((person) => person.name), mentionIds: mentioned.map((person) => person.id) });
    s.setMessages((all) => [...all, message, ...(toClient && canShare ? [makeEvent({ channel: channel.id, kind: "share", targetId: message.id, op: "add" })] : [])]);
    setPicked([]); setToClient(false); setText(""); writeDraft(channel.id, ""); setPriority("normal"); setLinked(""); onClearTarget(); onSent();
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
      setPending(null); requestId.current = null; onSent();
      if (text.trim()) sendText();
    } catch (error) {
      toast({ tone: "critical", title: "File not confirmed", description: error instanceof Error ? error.message : "Retry with the same file." });
    } finally { setSending(false); }
  };
  const submit = () => { if (pending) void sendFile(); else sendText(); };

  if (blocked) return <div className="border-t border-border bg-surface p-3"><p className="rounded-md bg-surface-sunken p-2.5 text-center text-sm text-fg-muted">Only supervisors and command roles can post in announcements.</p></div>;

  return (
    <div className="relative border-t border-border bg-surface p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-3">
      {(replyTo || editing) && (
        <div className="mb-2 flex items-start gap-2 rounded-lg border-l-4 border-primary bg-surface-sunken p-2">
          {editing ? <Pencil className="mt-0.5 size-4 shrink-0 text-primary" /> : <Reply className="mt-0.5 size-4 shrink-0 text-primary" />}
          <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-primary">{editing ? "Editing message" : `Replying to ${replyTo!.from === D.me.name ? "yourself" : replyTo!.from}`}</span>
            <span className="line-clamp-2 text-xs text-fg-muted">{editing ? "Press Enter to save. The original wording stays on record." : replyTo!.file ? replyTo!.file.name : shownText(replyTo!)}</span></span>
          <Button size="icon-sm" variant="ghost" aria-label="Cancel" onClick={onClearTarget}><X /></Button>
        </div>
      )}
      {pending && (
        <div className="mb-2 flex items-center gap-3 rounded-lg border border-border bg-surface-sunken p-2">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-subtle text-primary-subtle-foreground"><FileText className="size-5" /></span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{pending.name}</span><span className="text-xs text-fg-muted">{formatBytes(pending.size)} · ready to send</span></span>
          <Button size="icon-sm" variant="ghost" aria-label="Remove file" disabled={sending} onClick={() => { setPending(null); requestId.current = null; }}><X /></Button>
        </div>
      )}
      {!editing && !text && !pending && (
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          {quickReplies.map((reply) => <button key={reply} type="button" onClick={() => { s.setMessages((all) => [...all, makeMessage({ channel: channel.id, text: reply, kind: "status", replyTo: replyTo?.id })]); onClearTarget(); onSent(); }} className="rounded-full border border-border px-2.5 py-1 text-xs font-medium text-fg-secondary hover:bg-surface-hover">{reply}</button>)}
        </div>
      )}
      {!editing && (
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <button type="button" aria-label={`Priority: ${priorityLabel[priority]}. Change`} onClick={() => setPriority((value) => (value === "normal" ? "urgent" : value === "urgent" ? "critical" : "normal"))}
            className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium", priority === "critical" ? "border-critical bg-critical-subtle text-critical-subtle-foreground" : priority === "urgent" ? "border-warning bg-warning-subtle text-warning-text" : "border-border text-fg-secondary hover:bg-surface-hover")}><TriangleAlert className="size-3.5" />{priorityLabel[priority]}</button>
          {s.incidents.length > 0 && (
            <label className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs text-fg-secondary"><Link2 className="size-3.5" /><span className="sr-only">Link an incident</span>
              <select value={linked} onChange={(event) => setLinked(event.target.value)} className="max-w-36 bg-transparent text-xs outline-none"><option value="">Link incident</option>{s.incidents.filter((item) => item.status !== "closed").slice(0, 30).map((item) => <option key={item.id} value={item.ref}>{item.ref}</option>)}</select></label>
          )}
          {canShare && <button type="button" aria-pressed={toClient} onClick={() => setToClient((value) => !value)} className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium", toClient ? "border-primary bg-primary-subtle text-primary-subtle-foreground" : "border-border text-fg-secondary hover:bg-surface-hover")}><Building2 className="size-3.5" />{toClient ? "Will show on client page" : "Show on client page"}</button>}
          {priority === "critical" && <span className="text-xs text-critical-text">Critical messages ask everyone to acknowledge.</span>}
        </div>
      )}
      {showMentions && (
        <ul role="listbox" aria-label="Mention a colleague" className="absolute bottom-full left-3 z-40 mb-1 w-64 overflow-hidden rounded-lg border border-border bg-surface shadow-overlay">
          {suggestions.map((person, index) => (
            <li key={person.id} role="option" aria-selected={index === mentionIndex % suggestions.length}>
              <button type="button" onMouseDown={(event) => { event.preventDefault(); insertMention(person); }} className={cn("flex w-full items-center gap-2 px-3 py-2 text-left text-sm", index === mentionIndex % suggestions.length ? "bg-primary-subtle" : "hover:bg-surface-hover")}><Avatar name={person.name} size={24} /><span className="min-w-0"><span className="block truncate">{person.name}</span>{person.role && <span className="block truncate text-xs text-fg-muted">{person.role}</span>}</span></button>
            </li>
          ))}
        </ul>
      )}
      {pickerOpen && <MentionPicker people={candidates} onClose={() => setPickerOpen(false)} onPick={insertPicked} />}
      {emojiOpen && (
        <div className="absolute bottom-full left-3 z-40 mb-1 grid w-72 grid-cols-8 gap-0.5 rounded-lg border border-border bg-surface p-2 shadow-overlay" role="dialog" aria-label="Choose an emoji">
          {emojiPalette.map((emoji) => <button key={emoji} type="button" onClick={() => insertEmoji(emoji)} className="grid size-8 place-items-center rounded text-lg hover:bg-surface-hover" aria-label={emoji}>{emoji}</button>)}
        </div>
      )}
      <div className="flex items-end gap-1 rounded-xl border border-border bg-surface p-1.5 focus-within:border-primary">
        <input ref={fileInput} type="file" hidden accept=".pdf,.txt,.png,.jpg,.jpeg,application/pdf,text/plain,image/png,image/jpeg" onChange={(event) => { pick(event.target.files?.[0]); event.target.value = ""; }} />
        {!editing && <Button size="icon" variant="ghost" aria-label="Attach a file" onClick={() => fileInput.current?.click()}><Paperclip /></Button>}
        {!editing && <Button size="icon" variant="ghost" aria-label="Mention people" onClick={() => setPickerOpen(true)}><AtSign /></Button>}
        <Button size="icon" variant="ghost" aria-label="Add an emoji" aria-expanded={emojiOpen} onClick={() => setEmojiOpen((value) => !value)}><Smile /></Button>
        <Textarea ref={input} rows={1} value={text} maxLength={maxText} onChange={(event) => { setText(event.target.value); setCaret(event.target.selectionStart); setMentionIndex(0); }}
          onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
          placeholder={editing ? "Edit your message" : pending ? "Add a note, or send the file now" : `Message ${channel.name}`} aria-label={`Message ${channel.name}`}
          onPaste={(event) => { const file = Array.from(event.clipboardData.files)[0]; if (file && !editing) { event.preventDefault(); pick(file); } }}
          onKeyDown={(event) => {
            if (showMentions) {
              if (event.key === "ArrowDown") { event.preventDefault(); setMentionIndex((value) => value + 1); return; }
              if (event.key === "ArrowUp") { event.preventDefault(); setMentionIndex((value) => value + suggestions.length - 1); return; }
              if (event.key === "Enter" || event.key === "Tab") { event.preventDefault(); insertMention(suggestions[mentionIndex % suggestions.length]); return; }
            }
            if (event.key === "Escape") { if (emojiOpen) setEmojiOpen(false); else if (replyTo || editing) onClearTarget(); return; }
            if (event.key === "ArrowUp" && !text && !pending && !replyTo && !editing) { event.preventDefault(); onEditLast(); return; }
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); submit(); }
          }}
          className="max-h-40 min-h-10 flex-1 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0" />
        <Button size="icon" aria-label={editing ? "Save edit" : "Send"} loading={sending} disabled={pending ? false : !text.trim()} onClick={submit}><Send /></Button>
      </div>
      {text.length > maxText - 1000 && <p className="mt-1 text-right text-2xs text-warning-text">{maxText - text.length} characters left</p>}
      {s.sync.some((item) => item.id === "messages") && <p className="mt-1 text-xs text-warning-text">Messages are waiting to sync. Check Sync for details.</p>}
      <p className="mt-1.5 hidden text-2xs text-fg-muted sm:block">Enter to send, Shift+Enter for a new line, @ to mention, ↑ to edit your last message. Messages are retained under your organisation&apos;s communications policy and may be disclosed in investigations.</p>
    </div>
  );
}
