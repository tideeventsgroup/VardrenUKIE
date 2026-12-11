import * as React from "react";
import { cn } from "@/lib/utils";

/** Safe inline formatting for chat: links, @mentions, *bold* and `code`. Everything is built as React nodes, never as HTML. */
const token = /(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])|(@[A-Za-z][\w'’.-]*(?: [A-Z][\w'’.-]*)?)|(\*[^*\n]+\*)|(`[^`\n]+`)/g;

export function RichText({ text, mentions = [], me, mine, highlight }: { text: string; mentions?: string[]; me: string; mine?: boolean; highlight?: string }) {
  const nodes: React.ReactNode[] = [];
  let last = 0, index = 0;
  const plain = (value: string) => {
    if (!highlight) return value;
    const needle = highlight.toLowerCase(), lower = value.toLowerCase(), parts: React.ReactNode[] = [];
    let from = 0, at = lower.indexOf(needle);
    while (at >= 0) { parts.push(value.slice(from, at), <mark key={at} className="rounded-sm bg-warning-subtle px-0.5 text-fg">{value.slice(at, at + needle.length)}</mark>); from = at + needle.length; at = lower.indexOf(needle, from); }
    parts.push(value.slice(from));
    return parts;
  };
  for (const match of text.matchAll(token)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(<React.Fragment key={"t" + index++}>{plain(text.slice(last, start))}</React.Fragment>);
    const [raw, url, mention, bold, code] = match;
    if (url) nodes.push(<a key={"u" + index++} href={url} target="_blank" rel="noopener noreferrer nofollow" className={cn("break-all underline underline-offset-2", mine ? "text-white" : "text-primary")}>{url}</a>);
    else if (mention) {
      const name = mentions.find((candidate) => raw.slice(1).startsWith(candidate)) ?? mentions.find((candidate) => candidate.startsWith(raw.slice(1)));
      if (name) {
        const label = "@" + name;
        nodes.push(<span key={"m" + index++} className={cn("rounded px-1 font-semibold", name === me ? "bg-warning-subtle text-fg ring-1 ring-warning" : mine ? "bg-white/20" : "bg-primary-subtle text-primary-subtle-foreground")}>{label}</span>);
        last = start + label.length;
        continue;
      }
      nodes.push(<React.Fragment key={"t" + index++}>{raw}</React.Fragment>);
    } else if (bold) nodes.push(<strong key={"b" + index++}>{bold.slice(1, -1)}</strong>);
    else if (code) nodes.push(<code key={"c" + index++} className={cn("rounded px-1 font-mono text-[0.85em]", mine ? "bg-white/20" : "bg-surface-sunken")}>{code.slice(1, -1)}</code>);
    last = start + raw.length;
  }
  if (last < text.length) nodes.push(<React.Fragment key={"t" + index++}>{plain(text.slice(last))}</React.Fragment>);
  return <>{nodes}</>;
}
