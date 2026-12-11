"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/patterns/states";
import { toast } from "@/components/ui/toast";
import { dataSource } from "@/services";
import { buildThread, type Thread } from "@/domain/message-thread";
import type { Message } from "@/services/mock/data/ops";
import { useOpero, D } from "../store";
import { DirectDialog } from "./direct-dialog";
import { GroupDialog } from "./group-dialog";
import { BroadcastDialog, EmergencyDialog } from "./broadcast-dialog";
import { ConversationList } from "./conversation-list";
import { Conversation } from "./conversation";
import { useChatPrefs } from "./chat-prefs";
import { useEscalations } from "./use-escalations";

/** Teams and WhatsApp style conversations: list, chat, composer and file previews. One component serves portal, mobile and command. */
export function ChatWorkspace({ compact = false, className, initialId, onExit }: { compact?: boolean; className?: string; initialId?: string; onExit?: () => void }) {
  const s = useOpero();
  const prefs = useChatPrefs();
  const escalations = useEscalations();
  const [selected, setSelected] = React.useState(initialId ?? "");
  const [showChat, setShowChat] = React.useState(Boolean(initialId));
  const [directOpen, setDirectOpen] = React.useState(false);
  const [groupOpen, setGroupOpen] = React.useState(false);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [details, setDetails] = React.useState(false);
  const [broadcastOpen, setBroadcastOpen] = React.useState(false);
  const [alertOpen, setAlertOpen] = React.useState(false);
  const canSupervise = s.can("ops.supervise") || s.can("command");
  const channels = D.channels.filter((channel) => !channel.restricted || canSupervise);
  const channel = channels.find((item) => item.id === selected) ?? (compact ? undefined : channels[0]);

  const threads = React.useMemo(() => {
    const grouped = new Map<string, Message[]>();
    for (const message of s.messages) { const list = grouped.get(message.channel); if (list) list.push(message); else grouped.set(message.channel, [message]); }
    const result = new Map<string, Thread>();
    for (const [id, list] of grouped) result.set(id, buildThread(list, id));
    return result;
  }, [s.messages]);

  const open = (id: string) => { setSelected(id); setShowChat(true); };
  const viewing = Boolean(channel && (showChat || !compact));
  React.useEffect(() => {
    if (!channel || !viewing || document.hidden || !channel.unread) return;
    if (dataSource === "api") void s.markChannelRead(channel);
    else s.addChannel({ ...channel, unread: 0 });
  }, [channel?.id, channel?.unread, channel?.readThrough, viewing, s.markChannelRead, s.addChannel]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleAlerts = async () => {
    if (prefs.alerts) { prefs.setAlerts(false); return; }
    if (typeof Notification === "undefined") { toast({ tone: "warning", title: "Alerts unavailable", description: "This browser does not support desktop alerts." }); return; }
    const result = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (result === "granted") { prefs.setAlerts(true); toast({ tone: "success", title: "Desktop alerts on", description: "You will be told who wrote and where, never the message itself." }); }
    else toast({ tone: "warning", title: "Alerts not enabled", description: "Allow notifications for this site in your browser settings." });
  };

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

  const listClass = compact ? (showChat ? "hidden" : "flex w-full") : cn(showChat ? "hidden md:flex" : "flex", "w-full md:w-[340px] md:shrink-0");
  return (
    <div className={cn("flex h-full min-h-0 bg-background", className)}>
      <DirectDialog open={directOpen} onOpenChange={setDirectOpen} onCreated={(created) => open(created.id)} />
      <GroupDialog open={groupOpen} onOpenChange={setGroupOpen} onCreated={(created) => open(created.id)} />
      <BroadcastDialog open={broadcastOpen} onOpenChange={setBroadcastOpen} channels={channels} onSent={open} />
      <EmergencyDialog open={alertOpen} onOpenChange={setAlertOpen} channels={channels} defaultChannel={channel?.id} onSent={open} />
      <ConversationList channels={channels} threads={threads} selectedId={viewing ? channel?.id : undefined} compact={compact} canBroadcast={canSupervise} alertsOn={prefs.alerts} escalations={escalations} onToggleAlerts={() => void toggleAlerts()}
        onOpen={open} onDirect={() => setDirectOpen(true)} onGroup={() => setGroupOpen(true)} onBroadcast={() => setBroadcastOpen(true)} className={listClass} />
      {channel && (compact ? showChat : true) && (
        <Conversation key={channel.id} channel={channel} thread={threads.get(channel.id) ?? buildThread([], channel.id)} backButton={compact || !showChat ? compact : true}
          onBack={() => { if (onExit) onExit(); else setShowChat(false); }} className={!compact && !showChat ? "hidden md:flex" : undefined}
          details={details} onToggleDetails={() => setDetails((value) => !value)} onPreview={setPreview} previewId={preview} onAlert={() => setAlertOpen(true)} />
      )}
    </div>
  );
}
