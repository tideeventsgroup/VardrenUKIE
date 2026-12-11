"use client";
import * as React from "react";
import { CheckCheck, Clock, Send, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { ErrorState, EmptyState } from "@/components/patterns/states";

type Update = { id: string; at: string; text: string; fromClient: boolean; from: string; acknowledged?: boolean; acknowledgedAt?: string };
type Feed = { organisation: string; site: string; label: string; expires: string; updates: Update[] };
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" });

/** What a security company's client sees: updates their supervisor chose to share, and a way to ask for something. */
export function ClientPage() {
  const token = React.useRef("");
  const [feed, setFeed] = React.useState<Feed>();
  const [error, setError] = React.useState("");
  const [name, setName] = React.useState("");
  const [text, setText] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [sent, setSent] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const response = await fetch("/api/client-feed", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "view", token: token.current }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setFeed(body as Feed); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "This page could not be loaded."); }
  }, []);
  React.useEffect(() => {
    token.current = window.location.hash.slice(1);
    queueMicrotask(() => void load());
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 30_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const submit = async () => {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/client-feed", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "request", token: token.current, name, text, website }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setText(""); setSent(true); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Your request was not sent."); }
    finally { setBusy(false); }
  };

  if (!feed) return <main className="mx-auto grid min-h-dvh max-w-2xl place-items-center px-6">{error ? <ErrorState title="Page unavailable" body={error} /> : <EmptyState title="Loading updates…" />}</main>;
  return (
    <main className="mx-auto grid min-h-dvh max-w-2xl content-start gap-5 px-5 py-8">
      <header className="grid gap-1">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary"><ShieldCheck className="size-4" />{feed.organisation}</p>
        <h1 className="text-2xl font-semibold tracking-tight">{feed.site || feed.label}</h1>
        <p className="text-sm text-fg-muted">Live updates from your security team. This page refreshes automatically.</p>
      </header>

      <section aria-label="Updates" className="grid gap-3">
        {feed.updates.length === 0 && <p className="rounded-lg border border-border bg-surface p-4 text-sm text-fg-muted">No updates have been shared yet.</p>}
        {feed.updates.slice().reverse().map((update) => (
          <article key={update.id} className={update.fromClient ? "ml-8 rounded-lg border border-primary/30 bg-primary-subtle p-4" : "rounded-lg border border-border bg-surface p-4"}>
            <p className="flex items-center justify-between gap-3 text-xs text-fg-muted"><span className="font-semibold text-fg-secondary">{update.fromClient ? "You" : update.from}</span><time dateTime={update.at}>{when(update.at)}</time></p>
            <p className="mt-1 whitespace-pre-wrap break-words text-sm">{update.text}</p>
            {update.fromClient && <p className="mt-2 flex items-center gap-1.5 text-xs font-medium">{update.acknowledged ? <><CheckCheck className="size-4 text-success-text" />Received by the security team{update.acknowledgedAt ? ` at ${when(update.acknowledgedAt)}` : ""}</> : <><Clock className="size-4 text-warning-text" />Sent. Waiting for the security team to confirm.</>}</p>}
          </article>
        ))}
      </section>

      <section className="grid gap-3 rounded-lg border border-border bg-surface p-4" aria-label="Send a request">
        <h2 className="text-base font-semibold">Ask your security team</h2>
        <Field label="Your name" required><Input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={80} /></Field>
        <Field label="What do you need?" required><Textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={2000} rows={4} /></Field>
        <input value={website} onChange={(event) => setWebsite(event.target.value)} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        {error && <p role="alert" className="text-sm text-critical-text">{error}</p>}
        {sent && !error && <p className="text-sm text-success-text">Sent. You will see the team&apos;s confirmation above.</p>}
        <Button loading={busy} disabled={name.trim().length < 2 || text.trim().length < 2} onClick={() => void submit()}><Send />Send request</Button>
        <p className="text-xs text-fg-muted">In an emergency, call 999. This page is not monitored as an alarm.</p>
      </section>
      <p className="text-xs text-fg-muted">This link expires {when(feed.expires)}. Keep it private: anyone with it can see these updates.</p>
    </main>
  );
}
