import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Official Opero wordmark. Supplied artwork, never redrawn.
 * `tone="reverse"` uses the white variant for navy/dark surfaces
 * (navy letterforms shown in white, signal-blue dot unchanged).
 */
const RATIO = 1780 / 422;

export function Wordmark({
  height = 24,
  tone = "default",
  className,
  priority,
}: {
  height?: number;
  tone?: "default" | "reverse" | "auto";
  className?: string;
  priority?: boolean;
}) {
  const width = Math.round(height * RATIO);
  if (tone === "auto") {
    return (
      <span className={cn("inline-flex", className)} style={{ height }}>
        <Image src="/brand/opero-wordmark.png" alt="Opero" width={width} height={height} priority={priority} className="dark:hidden" />
        <Image src="/brand/opero-wordmark-reverse.png" alt="Opero" width={width} height={height} priority={priority} className="hidden dark:block" />
      </span>
    );
  }
  return (
    <Image
      src={tone === "reverse" ? "/brand/opero-wordmark-reverse.png" : "/brand/opero-wordmark.png"}
      alt="Opero"
      width={width}
      height={height}
      priority={priority}
      className={className}
    />
  );
}
