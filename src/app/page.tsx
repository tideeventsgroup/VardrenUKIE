import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";

const products = [
  ["Opero Mobile", "Frontline officer workspace", "In prototype"],
  ["Opero Command", "Incident dispatch and operational control", "In prototype"],
  ["Opero Intelligence", "Intelligence, sightings and person records", "In prototype"],
  ["Opero Evidence", "Digital evidence and statements", "In prototype"],
  ["Opero Connect", "Secure communications", "In prototype"],
  ["Opero Admin", "Organisation management and configuration", "In prototype"],
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-10 px-6 py-16">
      <div>
        <Wordmark tone="auto" height={48} priority />
        <p className="mt-5 font-brand text-2xl font-extrabold tracking-tight text-fg">Empowering the frontline.</p>
        <p className="mt-1 text-fg-secondary">One officer. One device. One platform.</p>
      </div>
      <Link href="/prototype" className="group flex items-center justify-between rounded-lg border border-primary bg-primary-subtle/40 p-4 hover:bg-primary-subtle">
        <span>
          <span className="block text-base font-semibold text-fg">Clickable prototype</span>
          <span className="text-sm text-fg-secondary">Sign in, Mobile, Medical, Command, portal and admin</span>
        </span>
        <ArrowRight className="size-5 text-primary" />
      </Link>
      <Link href="/design-system" className="group flex items-center justify-between rounded-lg border border-border bg-surface p-4 hover:border-primary">
        <span>
          <span className="block text-base font-semibold text-fg">Design system</span>
          <span className="text-sm text-fg-secondary">Tokens, components and operational patterns</span>
        </span>
        <ArrowRight className="size-5 text-fg-muted group-hover:text-primary" />
      </Link>
      <ul className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
        {products.map(([name, desc, when]) => (
          <li key={name} className="bg-surface p-4">
            <p className="text-sm font-semibold text-fg">{name}</p>
            <p className="text-sm text-fg-secondary">{desc}</p>
            <p className="mt-1 text-xs text-fg-muted">{when}</p>
          </li>
        ))}
      </ul>
      <p className="text-xs text-fg-muted">Supabase-backed sign-in, organization setup, incidents and evidence are available when the project credentials are configured. Other prototype modules continue to use demonstration data.</p>
    </main>
  );
}
