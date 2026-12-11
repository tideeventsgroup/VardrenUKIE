import { cn } from "@/lib/utils";

export function Avatar({ name, size = 32, className }: { name: string; size?: number; className?: string }) {
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      className={cn("inline-grid shrink-0 place-items-center rounded-full bg-primary-subtle font-semibold text-primary-subtle-foreground", className)}
    >
      {initials}
    </span>
  );
}
