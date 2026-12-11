import * as React from "react";

export function Section({ id, title, description, children }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-b border-border py-10 last:border-0">
      <div className="mb-5 max-w-2xl">
        <h2 className="text-xl font-semibold text-fg">{title}</h2>
        {description && <p className="mt-1 text-sm text-fg-secondary">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function Specimen({ label, children, className = "" }: { label?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-lg border border-border bg-surface ${className}`}>
      {label && <p className="border-b border-border px-4 py-2 text-2xs font-semibold uppercase tracking-wide text-fg-muted">{label}</p>}
      <div className="p-4">{children}</div>
    </div>
  );
}
