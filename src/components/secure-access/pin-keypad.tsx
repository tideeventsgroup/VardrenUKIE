"use client";
import * as React from "react";
import { Delete } from "lucide-react";
import { cn } from "@/lib/utils";

/** Six-dot PIN entry with a large keypad. Digits live only in component state and are cleared on completion. */
export function PinKeypad({ onComplete, busy, error, disabled }: { onComplete: (pin: string) => void; busy?: boolean; error?: string; disabled?: boolean }) {
  const [digits, setDigits] = React.useState("");
  const push = React.useCallback((digit: string) => {
    if (busy || disabled) return;
    setDigits((current) => {
      if (current.length >= 6) return current;
      const next = current + digit;
      if (next.length === 6) queueMicrotask(() => { onComplete(next); setDigits(""); });
      return next;
    });
  }, [busy, disabled, onComplete]);
  React.useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      if (/^\d$/.test(event.key)) push(event.key);
      else if (event.key === "Backspace") setDigits((current) => current.slice(0, -1));
    };
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, [push]);
  React.useEffect(() => { if (error) setDigits(""); }, [error]);
  return (
    <div className="flex flex-col items-center gap-5">
      <div role="status" aria-label={`${digits.length} of 6 digits entered`} className="flex gap-3">
        {Array.from({ length: 6 }, (_, index) => <span key={index} className={cn("size-3.5 rounded-full border-2 border-primary", index < digits.length && "bg-primary")} />)}
      </div>
      <p role="alert" className="min-h-5 text-center text-sm text-critical">{error}</p>
      <div className="grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => <Key key={digit} onClick={() => push(digit)} disabled={busy || disabled}>{digit}</Key>)}
        <span />
        <Key onClick={() => push("0")} disabled={busy || disabled}>0</Key>
        <Key onClick={() => setDigits((current) => current.slice(0, -1))} disabled={busy || disabled} label="Backspace"><Delete className="size-5" /></Key>
      </div>
    </div>
  );
}

function Key({ children, onClick, disabled, label }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; label?: string }) {
  return <button type="button" aria-label={label} onClick={onClick} disabled={disabled} className="grid size-16 place-items-center rounded-full border border-border bg-surface text-xl font-semibold text-fg hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50">{children}</button>;
}
