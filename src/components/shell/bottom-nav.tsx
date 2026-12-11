"use client";
import * as React from "react";
import { Home, MessagesSquare, Plus, Activity, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

export type BottomTab = "home" | "comms" | "create" | "activity" | "profile";
const tabs: { id: BottomTab; label: string; Icon: React.ElementType }[] = [
  { id: "home", label: "Home", Icon: Home },
  { id: "comms", label: "Chat", Icon: MessagesSquare },
  { id: "create", label: "Create", Icon: Plus },
  { id: "activity", label: "Activity", Icon: Activity },
  { id: "profile", label: "Profile", Icon: UserRound },
];

export function BottomNav({ active, onChange, activityCount, className }: { active: BottomTab; onChange: (t: BottomTab) => void; activityCount?: number; className?: string }) {
  return (
    <nav aria-label="Primary" className={cn("border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]", className)}>
      <ul className="grid grid-cols-5">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = active === id;
          if (id === "create") {
            return (
              <li key={id} className="grid place-items-center">
                <button onClick={() => onChange(id)} aria-label="Create record" aria-haspopup="dialog" className="grid h-12 w-14 place-items-center rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover">
                  <Icon className="size-6" strokeWidth={2.25} />
                </button>
              </li>
            );
          }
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
