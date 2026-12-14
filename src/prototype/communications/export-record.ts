import { brandPdfOptions } from "../documents/brand-pdf";
import { buildTranscript, canonical, pdfSafe, sha256Hex } from "@/domain/transcript";
import type { Thread } from "@/domain/message-thread";
import type { Message } from "@/services/mock/data/ops";
import { nameOfKey } from "./people";

/** Builds the PDF audit record of a conversation in the browser and returns its bytes with the integrity hash. */
export async function conversationRecordPdf(input: { channelId: string; channelName: string; scope: string; organisation: string; exportedBy: string; thread: Thread; messages: readonly Message[]; logoUrl: string; accent?: string }) {
  const raw = input.messages.filter((message) => message.channel === input.channelId).slice().sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  const hash = await sha256Hex(canonical(raw));
  const exportedAt = new Date().toISOString();
  const content = buildTranscript({ organisation: input.organisation, channel: pdfSafe(input.channelName), scope: input.scope, exportedBy: pdfSafe(input.exportedBy), exportedAt, items: input.thread.items.map((item) => (item.ack ? { ...item, ack: { ...item.ack, by: item.ack.by.map(nameOfKey), at: Object.fromEntries(Object.entries(item.ack.at ?? {}).map(([key, value]) => [nameOfKey(key), value])) } } : item)), rawRecords: raw, hash });
  const [{ createDocumentPdf }, font] = await Promise.all([import("../documents/pdf"), fetch("/fonts/vardren-poppins.woff")]);
  if (!font.ok) throw new Error("The document font could not be loaded.");
  const bytes = await createDocumentPdf({
    title: "Conversation record: " + pdfSafe(input.channelName), reference: "REC-" + hash.slice(0, 12).toUpperCase(), status: "export", updatedAt: new Date(exportedAt).toLocaleString("en-GB", { timeZone: "Europe/London" }), updatedBy: pdfSafe(input.exportedBy),
    content, ...(await brandPdfOptions({ logoUrl: input.logoUrl, accent: input.accent, organizationName: pdfSafe(input.organisation) })),
  }, new Uint8Array(await font.arrayBuffer()));
  return { bytes, hash, count: raw.length };
}

export function saveBlob(bytes: Uint8Array, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type }));
  const link = document.createElement("a");
  link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
