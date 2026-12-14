"use client";
import * as React from "react";
import { Lock } from "lucide-react";
import { useBrand } from "@/lib/brand-store";
import { Wordmark, PoweredByVardren } from "@/components/brand/wordmark";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { accessCall } from "@/services/api";
import { PinKeypad } from "./pin-keypad";
import type { StepUpRequest } from "@/lib/step-up";

type Status = { hasPin: boolean; locked: boolean; cooldownUntil: number };
const IDLE_LOCK_MS = 5 * 60_000;

/**
 * Lock screen, PIN setup and idle auto-lock. The server refuses every data
 * request while a session is locked; this component only offers the way back in.
 * Events: vardren:lock (lock now), vardren:set-pin (open PIN setup), vardren:locked (server says locked).
 */
export function SecureAccess({ identity, organisation, onUnlocked, onSignOut, onSwitchAccount }: { identity: string; organisation: string; onUnlocked: () => void; onSignOut: () => void; onSwitchAccount: () => void }) {
  const pinMessage = useBrand()?.login.pinMessage ?? "";
  const [status, setStatus] = React.useState<Status | null>(null);
  const [locked, setLocked] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [setup, setSetup] = React.useState<null | "enter" | "confirm">(null);
  const [first, setFirst] = React.useState("");
  const [forgot, setForgot] = React.useState(false);
  const lastActive = React.useRef(Date.now());
  const [stepUp, setStepUp] = React.useState<StepUpRequest | null>(null);

  const refresh = React.useCallback(async () => {
    try { const next = await accessCall<Status>("access.status"); setStatus(next); if (next.locked) setLocked(true); } catch { /* signed out or offline: nothing to lock */ }
  }, []);
  React.useEffect(() => { void refresh(); }, [refresh]);

  const lockNow = React.useCallback(async () => {
    try { await accessCall("access.lock"); setLocked(true); setError(""); }
    catch (reason) { toast({ tone: "warning", title: "Set a PIN first", description: reason instanceof Error ? reason.message : "A PIN is needed to lock this device." }); setSetup("enter"); }
  }, []);

  React.useEffect(() => {
    const onLock = () => void lockNow();
    const onSet = () => { setFirst(""); setError(""); setSetup("enter"); };
    const onServerLocked = () => setLocked(true);
    const onStep = (event: Event) => { const request = (event as CustomEvent<StepUpRequest & { handled: () => void }>).detail; request.handled(); setError(""); setStepUp(request); };
    window.addEventListener("vardren:step-up", onStep);
    window.addEventListener("vardren:lock", onLock); window.addEventListener("vardren:set-pin", onSet); window.addEventListener("vardren:locked", onServerLocked);
    return () => { window.removeEventListener("vardren:lock", onLock); window.removeEventListener("vardren:set-pin", onSet); window.removeEventListener("vardren:locked", onServerLocked); window.removeEventListener("vardren:step-up", onStep); };
  }, [lockNow]);

  // Idle auto-lock, only for people who have a PIN (otherwise the normal session idle limit applies).
  React.useEffect(() => {
    if (!status?.hasPin || locked) return;
    const touch = () => { lastActive.current = Date.now(); };
    const events = ["pointerdown", "keydown", "touchstart"] as const;
    events.forEach((name) => window.addEventListener(name, touch, { passive: true }));
    const timer = window.setInterval(() => { if (Date.now() - lastActive.current > IDLE_LOCK_MS) void lockNow(); }, 15_000);
    return () => { events.forEach((name) => window.removeEventListener(name, touch)); window.clearInterval(timer); };
  }, [status?.hasPin, locked, lockNow]);

  const unlock = async (pin: string) => {
    setBusy(true); setError("");
    try { await accessCall("access.unlock", { pin }); setLocked(false); lastActive.current = Date.now(); onUnlocked(); }
    catch (reason) {
      const message = reason instanceof Error ? reason.message : "Could not unlock.";
      setError(message);
      if (/sign in again/i.test(message)) { setLocked(false); onSignOut(); }
    } finally { setBusy(false); }
  };

  const confirmStepUp = async (pin: string) => {
    if (!stepUp) return;
    setBusy(true); setError("");
    try { await accessCall("access.stepUp", { pin }); const done = stepUp; setStepUp(null); done.resolve(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not confirm."); }
    finally { setBusy(false); }
  };
  const cancelStepUp = () => { stepUp?.reject(new Error("Confirmation cancelled.")); setStepUp(null); setError(""); };

  const choose = async (pin: string) => {
    if (setup === "enter") { setFirst(pin); setError(""); setSetup("confirm"); return; }
    if (pin !== first) { setError("The PINs did not match. Start again."); setFirst(""); setSetup("enter"); return; }
    setBusy(true);
    try { await accessCall("access.setPin", { pin }); setStatus({ hasPin: true, locked: false, cooldownUntil: 0 }); setSetup(null); toast({ tone: "success", title: "PIN saved", description: "You can now lock this device from the account menu." }); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save the PIN."); setFirst(""); setSetup("enter"); }
    finally { setBusy(false); }
  };

  return (
    <>
      <Dialog open={setup !== null && !locked} onOpenChange={(open) => { if (!open) { setSetup(null); setError(""); } }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{setup === "confirm" ? "Confirm your PIN" : status?.hasPin ? "Change your PIN" : "Set a six-digit PIN"}</DialogTitle>
            <DialogDescription>The PIN only unlocks a session you have already signed in to with your password and authenticator. It cannot sign you in.</DialogDescription>
          </DialogHeader>
          <PinKeypad onComplete={choose} busy={busy} error={error} />
          {status?.hasPin && <Button variant="secondary" onClick={async () => { await accessCall("access.removePin"); setStatus({ hasPin: false, locked: false, cooldownUntil: 0 }); setSetup(null); toast({ title: "PIN removed" }); }}>Remove PIN</Button>}
        </DialogContent>
      </Dialog>
      <Dialog open={stepUp !== null && !locked} onOpenChange={(open) => { if (!open) cancelStepUp(); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Confirm with your PIN</DialogTitle>
            <DialogDescription>This administrative action needs a fresh confirmation. It stays confirmed for five minutes on this device.</DialogDescription>
          </DialogHeader>
          <PinKeypad onComplete={confirmStepUp} busy={busy} error={error} />
        </DialogContent>
      </Dialog>
      {locked && (
        <div role="dialog" aria-modal="true" aria-label="Device locked" className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-brand p-6 text-white">
          <div className="flex w-full max-w-sm flex-col items-center gap-6 rounded-lg bg-surface p-8 text-fg">
            <Wordmark tenant />
            <div className="text-center">
              <Lock className="mx-auto mb-2 size-5 text-primary" />
              <p className="text-base font-semibold">{identity}</p>
              <p className="text-sm text-fg-muted">{organisation}</p>
              {pinMessage ? <p className="mt-2 text-sm text-fg-secondary">{pinMessage}</p> : null}
            </div>
            <PinKeypad onComplete={unlock} busy={busy} error={error} />
            <PoweredByVardren />
            <div className="flex w-full flex-col gap-2 text-sm">
              <button type="button" className="text-primary hover:underline" onClick={() => setForgot((value) => !value)}>Forgot PIN?</button>
              {forgot && <p className="text-fg-muted">Sign out and sign in again with your password and authenticator, then set a new PIN from the account menu.</p>}
              <div className="flex justify-between">
                <button type="button" className="text-fg-muted hover:underline" onClick={onSwitchAccount}>Switch account</button>
                <button type="button" className="text-fg-muted hover:underline" onClick={onSignOut}>Sign out</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
