"use client";
import * as React from "react";
import { Home, MessagesSquare, Activity, ListChecks, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";

export type BottomTab = "home" | "shift" | "comms" | "activity" | "launcher" | "create" | "profile";
const tabs: { id: BottomTab; label: string; Icon: React.ElementType }[] = [
  { id: "home", label: "Home", Icon: Home },
  { id: "shift", label: "Tasks", Icon: ListChecks },
  { id: "comms", label: "Chat", Icon: MessagesSquare },
  { id: "activity", label: "Activity", Icon: Activity },
  { id: "launcher", label: "Apps", Icon: LayoutGrid },
];

export function BottomNav({ active, onChange, activityCount, className }: { active: BottomTab; onChange: (t: BottomTab) => void; activityCount?: number; className?: string }) {
  return (
    <nav aria-label="Primary" className={cn("border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]", className)}>
      <ul className="grid grid-cols-5">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = active === id;
          return (
            <li key={id}>
              <button
                onClick={() => onChange(id)}
                aria-current={isActive ? "page" : undefined}
                className={cn("relative flex h-16 w-full flex-col items-center justify-center gap-1 text-2xs font-medium", isActive ? "text-primary" : "text-fg-muted hover:text-fg")}
              >
                {isActive && <span className="absolute inset-x-5 top-0 h-0.5 rounded-b-full bg-primary" aria-hidden />}
                <span className="relative">
                  <Icon className="size-[22px]" strokeWidth={isActive ? 2.25 : 1.75} />
                  {id === "activity" && activityCount ? <span className="absolute -right-2 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">{activityCount}</span> : null}
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
