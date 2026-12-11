import type { Message } from "./data/ops";

/** In the demonstration workspace, chat files live in this browser tab only. */
const urls = new Map<string, string>();
const allowed = ["application/pdf", "text/plain", "image/png", "image/jpeg"];

export function addLocalChatFile(file: File, channel: string, requestId: string, from: string): Message {
  if (!allowed.includes(file.type)) throw new Error("Choose a PDF, text file, PNG or JPEG.");
  if (file.size < 1 || file.size > 10 * 1024 * 1024) throw new Error("Files can be up to 10 MB.");
  const id = "MSG-" + requestId;
  const existing = urls.get(id);
  if (existing) URL.revokeObjectURL(existing);
  urls.set(id, URL.createObjectURL(file));
  return { id, channel, from, at: new Date().toISOString(), text: "Shared a file", file: { path: "demo/" + id, name: file.name, type: file.type, size: file.size, sha256: "" } };
}

export function localChatFileUrl(id: string) {
  const url = urls.get(id);
  if (!url) throw new Error("This demonstration file is only available in the tab that sent it.");
  return { url };
}
