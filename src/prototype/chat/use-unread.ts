"use client";
import * as React from "react";
import { dataSource } from "@/services";
import { chatCall } from "@/services/api";

/** Total unread messages across the conversations this person can read. Refreshes quietly and only while the page is visible. */
export function useChatUnread(enabled = true) {
  const [count, setCount] = React.useState(0);
  React.useEffect(() => {
    if (!enabled || dataSource !== "api") return;
    let live = true;
    const load = async () => { if (document.hidden) return; try { const channels = await chatCall<{ unread: number }[]>("chat.channels"); if (live) setCount(channels.reduce((sum, channel) => sum + channel.unread, 0)); } catch { /* keeps the last count */ } };
    void load();
    const timer = window.setInterval(() => void load(), 30_000);
    return () => { live = false; window.clearInterval(timer); };
  }, [enabled]);
  return count;
}
