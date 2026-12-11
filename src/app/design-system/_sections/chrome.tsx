"use client";
import * as React from "react";
import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { useTheme } from "@/components/providers/theme-provider";
import { Badge } from "@/components/ui/badge";

const toc = [
  ["brand", "Brand"], ["colour", "Colour"], ["type", "Typography"], ["layout", "Spacing and icons"],
  ["buttons", "Buttons"], ["inputs", "Inputs"], ["status", "Status"], ["records", "Record cards"], ["tabs", "Tabs and menus"],
  ["overlays", "Dialogs and notifications"], ["timeline", "Timeline"], ["evidence", "Upload and evidence"], ["data", "Tables and charts"],
  ["states", "System states"], ["emergency", "Emergency"], ["navigation", "Navigation"], ["form-builder", "Form builder"],
];

export function DesignSystemChrome({ children }: { children: React.ReactNode }) {
  const { theme, toggle } = useTheme();
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-4 sm:px-6">
          <Link href="/" aria-label="Opero home"><Wordmark tone="auto" height={20} /></Link>
          <span className="h-5 w-px bg-border" />
          <span className="text-sm font-semibold text-fg">Design system</span>
          <Badge tone="outline" className="font-mono">v0.1</Badge>
          <button onClick={toggle} className="ml-auto inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm text-fg-secondary hover:bg-surface-hover" aria-label="Toggle colour mode">
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"} mode</span>
          </button>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 sm:px-6 lg:grid-cols-[180px_1fr]">
        <nav aria-label="Contents" className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] overflow-y-auto py-10 lg:block">
          <ul className="grid gap-0.5 text-sm">
            {toc.map(([id, label]) => (
              <li key={id}><a href={`#${id}`} className="block rounded-sm px-2 py-1.5 text-fg-muted hover:bg-surface-hover hover:text-fg">{label}</a></li>
            ))}
          </ul>
        </nav>
        <main className="min-w-0">
          <div className="border-b border-border py-10">
            <p className="font-brand text-sm font-extrabold tracking-tight text-primary">Empowering the frontline.</p>
            <h1 className="mt-2 text-2xl font-semibold text-fg">Opero design system</h1>
            <p className="mt-2 max-w-2xl text-base text-fg-secondary">Foundations, components and operational patterns shared by Opero Mobile, Command, Intelligence, Evidence, Connect and Admin. Every example uses fictional data and mock services.</p>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
