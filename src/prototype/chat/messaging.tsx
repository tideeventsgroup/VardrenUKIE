"use client";
import * as React from "react";
import { dataSource } from "@/services";
import { ChatWorkspace } from "../communications/chat-workspace";
import { ChatApp } from "./chat-app";

/** The live workspace uses the new messaging. The offline demo data keeps the old screen, which only ever reads sample data. */
export function Messaging({ compact = false, className, initialId, initialIncident, onExit }: { compact?: boolean; className?: string; initialId?: string; initialIncident?: string; onExit?: () => void }) {
  if (dataSource === "api") return <ChatApp compact={compact} className={className} initialIncident={initialIncident} onExit={onExit} />;
  return <ChatWorkspace compact={compact} className={className} initialId={initialId} onExit={onExit} />;
}

const incidentKey = "opero.chat.incident";
/** Lets another screen ask messaging to open an incident's conversation, without a shared store. */
export const requestIncidentChat = (ref: string) => { try { sessionStorage.setItem(incidentKey, ref); } catch { /* the list opens instead */ } };
export const takeIncidentChat = () => { try { const ref = sessionStorage.getItem(incidentKey) ?? undefined; sessionStorage.removeItem(incidentKey); return ref; } catch { return undefined; } };
