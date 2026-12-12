"use client";
import { isSender } from "@/domain/sender";
import * as React from "react";
import { isEvent } from "@/domain/message-thread";
import { useOpero, D } from "../store";
import { useChatPrefs } from "./chat-prefs";
import { useEscalations } from "./use-escalations";
import { levelLabels, kindLabels } from "@/domain/escalation";

/**
 * Browser notifications and a tab-title badge for new chat. Notifications never include message text, so nothing
 * sensitive appears on a lock screen: they say who wrote and where. Muted chats stay quiet unless it is an
 * emergency alert, a critical or broadcast message, or an @mention.
 */
export function ChatAlerts() {
  const s = useOpero();
  const prefs = useChatPrefs();
  const seen = React.useRef<Set<string> | null>(null);
  const escalations = useEscalations();
  const levels = React.useRef(new Map<string, number>());
  const supervisor = s.can("ops.supervise") || s.can("command");

  React.useEffect(() => {
    if (seen.current === null) { seen.current = new Set(s.messages.map((message) => message.id)); return; }
    const fresh = s.messages.filter((message) => !seen.current!.has(message.id));
    for (const message of fresh) seen.current.add(message.id);
    // A large batch is a sign-in or reload, not new conversation.
    if (!prefs.alerts || fresh.length > 5 || typeof Notification === "undefined" || Notification.permission !== "granted" || !document.hidden) return;
    for (const message of fresh) {
      if (isSender(message, D.me) || isEvent(message)) continue;
      const channel = D.channels.find((item) => item.id === message.channel);
      if (!channel) continue;
      const mention = Boolean(message.mentions?.includes(D.me.name));
      const urgent = message.kind === "client" || message.kind === "alert" || message.kind === "broadcast" || message.kind === "checkin" || message.priority === "critical";
      if (prefs.muted.includes(channel.id) && !mention && !urgent) continue;
      try { new Notification(message.kind === "client" ? "Client request" : message.kind === "alert" ? "Emergency alert" : urgent ? "Priority message" : mention ? "You were mentioned" : "New message", { body: `${message.from} · ${channel.name}`, tag: channel.id, requireInteraction: urgent } as NotificationOptions & { requireInteraction?: boolean }); } catch { /* notifications unavailable */ }
    }
  }, [s.messages, prefs.alerts, prefs.muted]);

  // Supervisors and control are told when something has gone unanswered long enough to escalate to them.
  React.useEffect(() => {
    const open = new Set(escalations.map((item) => item.message.id));
    for (const id of levels.current.keys()) if (!open.has(id)) levels.current.delete(id);
    for (const { message, channel, state } of escalations) {
      const before = levels.current.get(message.id);
      levels.current.set(message.id, state.level);
      if (before === undefined || state.level <= before || state.level < 1 || !supervisor || !prefs.alerts || typeof Notification === "undefined" || Notification.permission !== "granted" || !document.hidden) continue;
      try { new Notification(`${kindLabels[state.kind]} unanswered`, { body: `${levelLabels[state.level]} · ${channel.name}`, tag: "esc-" + message.id, requireInteraction: true } as NotificationOptions & { requireInteraction?: boolean }); } catch { /* notifications unavailable */ }
    }
  }, [escalations, supervisor, prefs.alerts]);

  React.useEffect(() => {
    const total = D.channels.reduce((sum, channel) => sum + (prefs.muted.includes(channel.id) ? 0 : channel.unread), 0);
    const base = document.title.replace(/^\(\d+\)\s/, "");
    document.title = total > 0 ? `(${total}) ${base}` : base;
    return () => { document.title = document.title.replace(/^\(\d+\)\s/, ""); };
  }, [s.messages, prefs.muted]);

  return null;
}
