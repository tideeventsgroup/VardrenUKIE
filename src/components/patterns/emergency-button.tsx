"use client";
import * as React from "react";
import { Siren, Check, Loader2, AlertTriangle, X, Radio } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/**
 * Emergency assistance.
 * Deliberate activation: press and hold for HOLD_MS. Releasing early cancels.
 * State only advances to "delivered" when the (mock) service confirms receipt,
 * and to "acknowledged" when a controller acknowledges. Nothing is implied.
 */
const HOLD_MS = 2000;
type Phase = "idle" | "holding" | "sending" | "delivered" | "acknowledged" | "failed" | "cancelled";

export function EmergencyAssist({
  send,
  compact,
}: {
  /** Resolves "delivered" or throws. Supplied by the mock service layer. */
  send?: () => Promise<{ deliveredAt: string; acknowledgedBy?: Promise<string> }>;
  compact?: boolean;
}) {
  const [phase, setPhase] = React.useState<Phase>("idle");
  const [progress, setProgress] = React.useState(0);
  const [ackBy, setAckBy] = React.useState<string>();
  const raf = React.useRef<number>(0);

  const defaultSend = React.useCallback(async () => {
    await new Promise((r) => setTimeout(r, 1400));
    return {
      deliveredAt: new Date().toISOString(),
      acknowledgedBy: new Promise<string>((r) => setTimeout(() => r("Control Room · J. Okafor"), 2600)),
    };
  }, []);

  const fire = async () => {
    setPhase("sending");
    try {
      const res = await (send ?? defaultSend)();
      setPhase("delivered");
      res.acknowledgedBy?.then((who) => { setAckBy(who); setPhase("acknowledged"); });
    } catch {
      setPhase("failed");
    }
  };

  const down = () => {
    if (phase !== "idle" && phase !== "cancelled") return;
    setPhase("holding");
    const begin = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - begin) / HOLD_MS);
      setProgress(p);
      if (p >= 1) { fire(); return; }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  const up = () => {
    if (phase !== "holding") return;
    cancelAnimationFrame(raf.current);
    setProgress(0);
    setPhase("cancelled");
    setTimeout(() => setPhase((p) => (p === "cancelled" ? "idle" : p)), 1600);
  };
  React.useEffect(() => () => cancelAnimationFrame(raf.current), []);

  if (phase === "sending" || phase === "delivered" || phase === "acknowledged" || phase === "failed") {
    const cfg = {
      sending: { Icon: Loader2, spin: true, title: "Sending alert…", body: "Not yet confirmed. Stay on the radio if you can.", cls: "border-critical bg-critical-subtle" },
      delivered: { Icon: Radio, spin: false, title: "Alert delivered to control", body: "Received by the server. Waiting for a controller to acknowledge.", cls: "border-critical bg-critical-subtle" },
      acknowledged: { Icon: Check, spin: false, title: "Acknowledged", body: `${ackBy}. Help is being arranged. Your location is being shared with control.`, cls: "border-success bg-success-subtle" },
      failed: { Icon: AlertTriangle, spin: false, title: "Alert NOT delivered", body: "No connection to Vardren. Use your radio or call 999 now.", cls: "border-critical bg-critical text-white" },
    }[phase];
    return (
      <div role="alert" className={cn("rounded-lg border-2 p-4", cfg.cls)}>
        <div className="flex items-start gap-3">
          <cfg.Icon className={cn("mt-0.5 size-6 shrink-0", cfg.spin && "animate-spin", phase === "failed" ? "text-white" : phase === "acknowledged" ? "text-success-text" : "text-critical-text")} />
          <div className="flex-1">
            <p className="text-base font-bold">{cfg.title}</p>
            <p className={cn("mt-0.5 text-sm", phase === "failed" ? "text-white/90" : "text-fg-secondary")}>{cfg.body}</p>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          {phase === "failed" && <Button variant="secondary" size="lg" block onClick={fire}>Retry</Button>}
          {phase !== "sending" && (
            <Button variant="ghost" size="lg" block onClick={() => { setPhase("idle"); setProgress(0); setAckBy(undefined); }} className={phase === "failed" ? "text-white hover:bg-white/10" : ""}>
              <X /> {phase === "acknowledged" ? "Close" : "Stand down"}
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-1.5">
      <button
        type="button"
        onPointerDown={down}
        onPointerUp={up}
        onPointerLeave={up}
        onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); down(); } }}
        onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") up(); }}
        aria-label="Emergency assistance. Press and hold for 2 seconds to send."
        className={cn(
          "relative flex w-full touch-none select-none items-center justify-center gap-2 overflow-hidden rounded-lg border-2 border-critical bg-surface font-bold text-critical-text",
          compact ? "h-12 text-sm" : "h-14 text-md",
        )}
      >
        <span aria-hidden className="absolute inset-y-0 left-0 bg-critical" style={{ width: `${progress * 100}%` }} />
        <span className={cn("relative inline-flex items-center gap-2", progress > 0.5 && "text-white")}>
          <Siren className="size-5" aria-hidden />
          {phase === "holding" ? "Keep holding…" : "Hold for emergency assistance"}
        </span>
      </button>
      <p className="text-center text-xs text-fg-muted" aria-live="polite">
        {phase === "cancelled" ? "Released early. No alert sent." : "Press and hold 2 seconds. Release to cancel."}
      </p>
    </div>
  );
}
