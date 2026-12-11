"use client";
import * as React from "react";
import { isEvent } from "@/domain/message-thread";
import { useOpero, D } from "../store";
import { useChatPrefs } from "./chat-prefs";

/**
 * Browser notifications and a tab-title badge for new chat. Notifications never include message text, so nothing
 * sensitive appears on a lock screen: they say who wrote and where. Muted chats stay quiet unless it is an
 * emergency alert, a critical or broadcast message, or an @mention.
 */
export function ChatAlerts() {
  const s = useOpero();
  const prefs = useChatPrefs();
  const seen = React.useRef<Set<string> | null>(null);

  React.useEffect(() => {
    if (seen.current === null) { seen.current = new Set(s.messages.map((message) => message.id)); return; }
    const fresh = s.messages.filter((message) => !seen.current!.has(message.id));
    for (const message of fresh) seen.current.add(message.id);
    // A large batch is a sign-in or reload, not new conversation.
    if (!prefs.alerts || fresh.length > 5 || typeof Notification === "undefined" || Notification.permission !== "granted" || !document.hidden) return;
    for (const message of fresh) {
      if (message.from === D.me.name || isEvent(message)) continue;
      const channel = D.channels.find((item) => item.id === message.channel);
      if (!channel) continue;
      const mention = Boolean(message.mentions?.includes(D.me.name));
      const urgent = message.kind === "alert" || message.kind === "broadcast" || message.kind === "checkin" || message.priority === "critical";
      if (prefs.muted.includes(channel.id) && !mention && !urgent) continue;
      try { new Notification(message.kind === "alert" ? "Emergency alert" : urgent ? "Priority message" : mention ? "You were mentioned" : "New message", { body: `${message.from} · ${channel.name}`, tag: channel.id, requireInteraction: urgent } as NotificationOptions & { requireInteraction?: boolean }); } catch { /* notifications unavailable */ }
    }
  }, [s.messages, prefs.alerts, prefs.muted]);

  React.useEffect(() => {
    const total = D.channels.reduce((sum, channel) => sum + (prefs.muted.includes(channel.id) ? 0 : channel.unread), 0);
    const base = document.title.replace(/^\(\d+\)\s/, "");
    document.title = total > 0 ? `(${total}) ${base}` : base;
    return () => { document.title = document.title.replace(/^\(\d+\)\s/, ""); };
  }, [s.messages, prefs.muted]);

  return null;
}
