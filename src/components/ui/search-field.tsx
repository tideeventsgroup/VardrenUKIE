"use client";
import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { inputBase } from "./input";

export function SearchField({
  value,
  onValueChange,
  className,
  shortcut,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: string;
  onValueChange: (v: string) => void;
  shortcut?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" aria-hidden />
      <input
        type="search"
        role="searchbox"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className={cn(inputBase, "h-11 pl-9 pr-10 sm:h-10 [&::-webkit-search-cancel-button]:hidden")}
        {...props}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onValueChange("")}
          aria-label="Clear search"
          className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg"
        >
          <X className="size-4" />
        </button>
      ) : shortcut ? (
        <kbd className="absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-surface-sunken px-1.5 font-mono text-2xs text-fg-muted sm:block">
          {shortcut}
        </kbd>
      ) : null}
    </div>
  );
}
