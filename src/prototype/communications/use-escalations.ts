"use client";
import * as React from "react";
import { escalationKind, escalationState, type EscalationState } from "@/domain/escalation";
import { isEvent } from "@/domain/message-thread";
import type { Channel, Message } from "@/services/mock/data/ops";
import { useVardren, D } from "../store";
import { expectedNames, usePeople } from "./people";

/** Re-renders on an interval so elapsed times and escalation levels stay current. */
export function useNow(intervalMs = 10_000) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), intervalMs); return () => window.clearInterval(timer); }, [intervalMs]);
  return now;
}

export type OpenEscalation = { message: Message; channel: Channel; state: EscalationState };

/** Every message that is still waiting for a response, worst first. Runs on whichever devices have Vardren open. */
export function useEscalations(): OpenEscalation[] {
  const s = useVardren();
  const people = usePeople();
  const now = useNow();
  const canSupervise = s.can("ops.supervise") || s.can("command");
  return React.useMemo(() => {
    const channels = new Map(D.channels.filter((channel) => !channel.restricted || canSupervise).map((channel) => [channel.id, channel]));
    const open: OpenEscalation[] = [];
    for (const message of s.messages) {
      if (isEvent(message) || !escalationKind(message)) continue;
      const channel = channels.get(message.channel);
      if (!channel) continue;
      const state = escalationState(message, now, expectedNames(channel, people, D.me));
      if (state) open.push({ message, channel, state });
    }
    return open.sort((a, b) => b.state.level - a.state.level || b.state.elapsedSec - a.state.elapsedSec);
  }, [s.messages, now, people, canSupervise]);
}
