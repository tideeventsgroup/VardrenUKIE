"use client";
import * as React from "react";
import { Bell, BellOff, Download, FileText, Info, Pin, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { shownText, type Thread, type ThreadMessage } from "@/domain/message-thread";
import { toast } from "@/components/ui/toast";
import { useVardren, D } from "../store";
import { ClientLinks } from "./client-links";
import { conversationRecordPdf, saveBlob } from "./export-record";
import { formatBytes } from "./file-preview";
import { useChatPrefs } from "./chat-prefs";
import { usePeople } from "./people";
import type { Channel } from "@/services/mock/data/ops";

type Tab = "info" | "members" | "files" | "pins";

export function DetailsPanel({ channel, thread, canSupervise, isPrivate, files, onClose, onPreview, onJump }: {
  channel: Channel; thread: Thread; canSupervise: boolean; isPrivate: boolean; files: (ThreadMessage & { file: NonNullable<ThreadMessage["file"]> })[]; onClose: () => void; onPreview: (id: string) => void; onJump: (id: string) => void;
}) {
  const s = useVardren();
  const [tab, setTab] = React.useState<Tab>("info");
  const [exporting, setExporting] = React.useState(false);
  const prefs = useChatPrefs();
  const people = usePeople();
  const pinned = prefs.pinned.includes(channel.id), muted = prefs.muted.includes(channel.id);
  const access = channel.kind === "direct" ? "Only the two participants can read this conversation."
    : channel.kind === "group" && channel.participantIds ? "Only the selected participants can read this group."
    : channel.kind === "site" && channel.siteId ? "Available to members assigned to this site."
    : channel.kind === "site" ? "This older channel is organisation-wide."
    : channel.restricted ? "Supervisors and command roles only." : "Available to everyone in your organisation.";
  const active = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of thread.items) counts.set(item.from, (counts.get(item.from) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [thread.items]);
  // The people list leaves out the signed-in user, so the one unknown participant is you.
  const unknown = channel.participantIds?.filter((id) => !people.some((person) => person.id === id)) ?? [];
  const members = channel.participantIds
    ? channel.participantIds.map((id) => {
      const known = people.find((person) => person.id === id);
      const me = id === D.me.id || (people.length > 0 && unknown.length === 1 && unknown[0] === id);
      return { id, me, name: known?.name ?? (me ? D.me.name : "Colleague") };
    }).sort((a, b) => a.name.localeCompare(b.name))
    : null;
  const exportRecord = async () => {
    setExporting(true);
    try {
      const { bytes, hash, count } = await conversationRecordPdf({ channelId: channel.id, channelName: channel.name, scope: access, organisation: D.ORG.name, exportedBy: D.me.name, thread, messages: s.messages, logoUrl: s.preferences?.branding.logo || "/brand/vardren-wordmark.png", accent: s.preferences?.branding.accent });
      saveBlob(bytes, `conversation-record-${channel.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 40) || "chat"}-${hash.slice(0, 8)}.pdf`, "application/pdf");
      s.log("Conversation record exported", channel.name, `${count} records, hash ${hash.slice(0, 16)}`);
      toast({ tone: "success", title: "Record exported", description: `${count} records. The export is in the audit log.` });
    } catch (error) { toast({ tone: "critical", title: "Export failed", description: error instanceof Error ? error.message : "Try again." }); }
    finally { setExporting(false); }
  };
  const tabs: { id: Tab; label: string; icon: typeof Info; count?: number }[] = [
    { id: "info", label: "Info", icon: Info }, { id: "members", label: "People", icon: Users }, { id: "files", label: "Files", icon: FileText, count: files.length }, { id: "pins", label: "Pinned", icon: Pin, count: thread.pins.length },
  ];

  return (
    <aside className="absolute inset-0 z-30 flex w-full flex-col sm:inset-y-0 sm:left-auto sm:right-0 sm:w-80 border-l border-border bg-surface shadow-overlay lg:static lg:shadow-none" aria-label="Conversation details">
      <div className="flex items-center justify-between border-b border-border px-4 py-3"><p className="text-sm font-semibold">Details</p><Button size="icon-sm" variant="ghost" aria-label="Close details" onClick={onClose}><X /></Button></div>
      <div role="tablist" className="flex border-b border-border">
        {tabs.map(({ id, label, icon: TabIcon, count }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("flex flex-1 flex-col items-center gap-0.5 border-b-2 px-1 py-2 text-2xs font-medium", tab === id ? "border-primary text-primary" : "border-transparent text-fg-muted hover:text-fg")}>
            <TabIcon className="size-4" />{label}{count ? ` (${count})` : ""}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 text-sm">
        {tab === "info" && (
          <div className="grid gap-4">
            <section><h3 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Access</h3><p className="mt-1 text-fg-secondary">{access}</p></section>
            <section className="grid gap-2"><h3 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">On this device</h3>
              <Button variant="secondary" size="sm" onClick={() => prefs.toggle("pinned", channel.id)}><Pin />{pinned ? "Unpin from top of list" : "Pin to top of list"}</Button>
              <Button variant="secondary" size="sm" onClick={() => prefs.toggle("muted", channel.id)}>{muted ? <Bell /> : <BellOff />}{muted ? "Unmute notifications" : "Mute notifications"}</Button>
              <p className="text-xs text-fg-muted">Muting silences desktop alerts and unread highlights here. Emergency alerts, critical messages and @mentions always come through.</p>
            </section>
            {canSupervise && <section className="grid gap-2"><h3 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Evidence</h3>
              <Button variant="secondary" size="sm" loading={exporting} onClick={() => void exportRecord()}><Download />Export conversation record (PDF)</Button>
              <p className="text-xs text-fg-muted">Every message with exact times, edits, withdrawals, acknowledgements and file fingerprints, sealed with a SHA-256 integrity hash. Exports are logged.</p></section>}
            {canSupervise && !isPrivate && <ClientLinks channel={channel} />}
            <section><h3 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Record keeping</h3><p className="mt-1 text-fg-secondary">Messages cannot be deleted. Edits and withdrawals keep the original wording on record for supervisors and investigations.</p></section>
          </div>
        )}
        {tab === "members" && (
          <ul className="grid gap-1">
            {members ? members.map((member) => <li key={member.id} className="flex items-center gap-3 rounded-md p-1.5"><Avatar name={member.name} size={32} /><span className="font-medium">{member.name}{member.me ? " (you)" : ""}</span></li>)
              : <>
                <li className="mb-2 text-fg-muted">Open to everyone with access to this channel. People who have posted here:</li>
                {active.length === 0 && <li className="text-fg-muted">Nobody has posted yet.</li>}
                {active.map(([name, count]) => <li key={name} className="flex items-center gap-3 rounded-md p-1.5"><Avatar name={name} size={32} /><span className="min-w-0 flex-1 font-medium">{name}{name === D.me.name ? " (you)" : ""}</span><span className="text-xs text-fg-muted">{count} message{count === 1 ? "" : "s"}</span></li>)}
              </>}
          </ul>
        )}
        {tab === "files" && (files.length === 0 ? <p className="text-fg-muted">No files shared yet. Drag a file into the chat to share it.</p> : (
          <ul className="grid gap-2">{files.slice().reverse().map((message) => (
            <li key={message.id}><button type="button" onClick={() => onPreview(message.id)} className="flex w-full items-center gap-2 rounded-md border border-border p-2 text-left hover:bg-surface-hover">
              <FileText className="size-4 shrink-0 text-fg-muted" /><span className="min-w-0"><span className="block truncate font-medium">{message.file.name}</span><span className="text-xs text-fg-muted">{formatBytes(message.file.size)} · {message.from}</span></span>
            </button></li>))}</ul>
        ))}
        {tab === "pins" && (thread.pins.length === 0 ? <p className="text-fg-muted">Nothing pinned. Use the ⋯ menu on a message to pin it for everyone in this conversation.</p> : (
          <ul className="grid gap-2">{thread.pins.map((message) => (
            <li key={message.id}><button type="button" onClick={() => onJump(message.id)} className="w-full rounded-md border border-border p-2 text-left hover:bg-surface-hover">
              <span className="block text-xs font-semibold text-fg-secondary">{message.from} · pinned by {message.pinned!.by === D.me.name ? "you" : message.pinned!.by}</span>
              <span className="line-clamp-3 break-words">{message.file ? message.file.name : shownText(message)}</span>
            </button></li>))}</ul>
        ))}
      </div>
    </aside>
  );
}
