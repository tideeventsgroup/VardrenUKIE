"use client";
import { brandPdfOptions } from "../documents/brand-pdf";
import { nameOfKey } from "./people";
import * as React from "react";
import { Clock, Download, FileText, ShieldCheck, TriangleAlert, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/patterns/states";
import { toast } from "@/components/ui/toast";
import { toCsv } from "@/lib/csv";
import { escalationSteps, formatElapsed, kindLabels, type EscalationKind } from "@/domain/escalation";
import { isEvent } from "@/domain/message-thread";
import { pdfSafe } from "@/domain/transcript";
import { responseRows, summarise, type ResponseRow } from "@/domain/response-stats";
import { useVardren, D } from "../store";
import { saveBlob } from "./export-record";

const ranges = [{ days: 7, label: "Last 7 days" }, { days: 30, label: "Last 30 days" }, { days: 90, label: "Last 90 days" }];
const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) + "%" : "n/a");
const time = (seconds: number | null) => (seconds === null ? "n/a" : formatElapsed(seconds));
const stamp = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" });

/** Evidence for tenders and client reviews: how fast alerts, check-ins and client requests were answered. */
export function ResponseReport() {
  const s = useVardren();
  const [days, setDays] = React.useState(30);
  const [busy, setBusy] = React.useState(false);
  const [to] = React.useState(() => Date.now() + 60_000);
  const from = to - days * 864e5;
  const rows = React.useMemo(() => responseRows(s.messages.filter((message) => !isEvent(message)), from, to), [s.messages, from, to]);
  const total = summarise(rows);
  const names = new Map(D.channels.map((channel) => [channel.id, channel.name]));
  const byChannel = React.useMemo(() => {
    const groups = new Map<string, ResponseRow[]>();
    for (const row of rows) groups.set(row.channel, [...(groups.get(row.channel) ?? []), row]);
    return [...groups].map(([id, list]) => ({ id, name: names.get(id) ?? "Unknown channel", ...summarise(list) })).sort((a, b) => b.total - a.total);
  }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const kinds = (Object.keys(kindLabels) as EscalationKind[]).map((kind) => ({ kind, ...summarise(rows.filter((row) => row.kind === kind)) })).filter((item) => item.total > 0);
  const open = rows.filter((row) => !row.answered);
  const untimed = rows.filter((row) => row.answered && row.firstResponseSec === null).length;
  const label = ranges.find((range) => range.days === days)!.label;

  const csv = () => {
    saveBlob(new TextEncoder().encode(toCsv([["Sent", "Channel", "Type", "Target (seconds)", "First response (seconds)", "Answered by", "Within target"],
      ...rows.map((row) => [row.sentAt, names.get(row.channel) ?? row.channel, kindLabels[row.kind], escalationSteps[row.kind][0], row.firstResponseSec ?? "", row.responder ? nameOfKey(row.responder) : "", row.withinTarget === null ? "" : row.withinTarget ? "yes" : "no"])])), `response-times-${days}d-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv;charset=utf-8");
    s.log("Response times exported", label, `${rows.length} messages`);
  };
  const pdf = async () => {
    setBusy(true);
    try {
      const lines = [`Period: ${label}, to ${stamp(new Date(to).toISOString())}`, "", `Requests that needed a response: ${total.total}`, `Answered: ${total.answered} (${pct(total.answered, total.total)})`, `Unanswered: ${total.unanswered}`, `Answered within target: ${total.withinTarget} of ${total.timed} timed (${pct(total.withinTarget, total.timed)})`, `Median first response: ${time(total.medianSec)}`, `90th percentile: ${time(total.p90Sec)}`, `Fastest: ${time(total.fastestSec)}`, "",
        "Targets for first response: " + (Object.keys(kindLabels) as EscalationKind[]).map((kind) => `${kindLabels[kind]} ${formatElapsed(escalationSteps[kind][0])}`).join(", "), "", "By type", ...kinds.map((item) => `  ${kindLabels[item.kind]}: ${item.total} sent, ${pct(item.answered, item.total)} answered, median ${time(item.medianSec)}, within target ${pct(item.withinTarget, item.timed)}`), "", "By channel", ...byChannel.map((item) => `  ${item.name}: ${item.total} sent, ${pct(item.answered, item.total)} answered, median ${time(item.medianSec)}, within target ${pct(item.withinTarget, item.timed)}`), "",
        untimed ? `${untimed} older acknowledgement${untimed === 1 ? " has" : "s have"} no recorded time and are left out of the timings.` : "", "Times are measured from when a message was sent to the first acknowledgement by someone other than the sender. Every figure is calculated from the stored message record."].filter((line, index, all) => line !== "" || all[index - 1] !== "");
      const [{ createDocumentPdf }, font] = await Promise.all([import("../documents/pdf"), fetch("/fonts/vardren-poppins.woff")]);
      if (!font.ok) throw new Error("The document font could not be loaded.");
      const bytes = await createDocumentPdf({ title: "Communications response report", reference: "RESP-" + new Date().toISOString().slice(0, 10), status: "report", updatedAt: new Date().toLocaleString("en-GB", { timeZone: "Europe/London" }), updatedBy: pdfSafe(D.me.name), content: pdfSafe(lines.join("\n")), ...(await brandPdfOptions({ logoUrl: s.preferences?.branding.logo || "/brand/vardren-wordmark.png", accent: s.preferences?.branding.accent, organizationName: pdfSafe(D.ORG.name) })) }, new Uint8Array(await font.arrayBuffer()));
      saveBlob(bytes, `response-report-${days}d.pdf`, "application/pdf");
      s.log("Response report exported", label, `${rows.length} messages`);
    } catch (error) { toast({ tone: "critical", title: "Report not created", description: error instanceof Error ? error.message : "Try again." }); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-semibold">Response times</h2><p className="text-sm text-fg-muted">How quickly emergency alerts, critical messages, check-ins, broadcasts and client requests were answered.</p></div>
        <div className="flex flex-wrap gap-2">
          <select value={days} onChange={(event) => setDays(Number(event.target.value))} aria-label="Period" className="h-10 rounded-md border border-border bg-surface px-2 text-sm">{ranges.map((range) => <option key={range.days} value={range.days}>{range.label}</option>)}</select>
          <Button variant="secondary" onClick={csv} disabled={!rows.length}><Download />CSV</Button>
          <Button loading={busy} onClick={() => void pdf()} disabled={!rows.length}><FileText />PDF report</Button>
        </div>
      </div>

      {rows.length === 0 ? <EmptyState title="Nothing to measure yet" body="Alerts, check-ins, broadcasts, critical messages and client requests appear here once they have been sent." /> : <>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[[Users, "Needed a response", String(total.total), `${total.answered} answered`], [Clock, "Median first response", time(total.medianSec), `90th percentile ${time(total.p90Sec)}`], [ShieldCheck, "Within target", pct(total.withinTarget, total.timed), `${total.withinTarget} of ${total.timed} timed`], [TriangleAlert, "Unanswered", String(total.unanswered), total.unanswered ? "Needs follow-up" : "None outstanding"]].map(([Icon, title, value, note]) => {
            const I = Icon as React.ElementType;
            return <div key={title as string} className="rounded-lg border border-border bg-surface p-4"><p className="flex items-center gap-1.5 text-sm text-fg-secondary"><I className="size-4" />{title as string}</p><p className="mt-1 text-2xl font-semibold">{value as string}</p><p className="text-xs text-fg-muted">{note as string}</p></div>;
          })}
        </div>
        {untimed > 0 && <p className="rounded-md bg-surface-sunken p-3 text-sm text-fg-secondary">{untimed} older acknowledgement{untimed === 1 ? "" : "s"} have no recorded time, so they count as answered but are left out of the timings. New acknowledgements are always timed.</p>}
        {[["By type", kinds.map((item) => ({ key: item.kind, name: `${kindLabels[item.kind]} (target ${formatElapsed(escalationSteps[item.kind][0])})`, ...item }))], ["By channel", byChannel.map((item) => ({ key: item.id, ...item }))]].map(([title, list]) => (
          <section key={title as string} className="overflow-x-auto rounded-lg border border-border bg-surface">
            <h3 className="border-b border-border px-4 py-2.5 text-sm font-semibold">{title as string}</h3>
            <table className="w-full min-w-[34rem] text-left text-sm"><thead className="text-xs text-fg-muted"><tr><th className="px-4 py-2 font-medium">Name</th><th className="px-2 font-medium">Sent</th><th className="px-2 font-medium">Answered</th><th className="px-2 font-medium">Median</th><th className="px-2 font-medium">Within target</th></tr></thead>
              <tbody>{(list as { key: string; name: string; total: number; answered: number; medianSec: number | null; withinTarget: number; timed: number }[]).map((item) => <tr key={item.key} className="border-t border-border"><td className="px-4 py-2 font-medium">{item.name}</td><td className="px-2">{item.total}</td><td className="px-2">{pct(item.answered, item.total)}</td><td className="px-2">{time(item.medianSec)}</td><td className="px-2">{pct(item.withinTarget, item.timed)}</td></tr>)}</tbody></table>
          </section>
        ))}
        {open.length > 0 && <section className="rounded-lg border border-critical/40 bg-critical-subtle p-4"><h3 className="text-sm font-semibold text-critical-subtle-foreground">Unanswered ({open.length})</h3>
          <ul className="mt-2 grid gap-1 text-sm">{open.slice(-10).reverse().map((row) => <li key={row.id}>{stamp(row.sentAt)} · {kindLabels[row.kind]} · {names.get(row.channel) ?? "Unknown channel"}</li>)}</ul></section>}
      </>}
    </div>
  );
}
