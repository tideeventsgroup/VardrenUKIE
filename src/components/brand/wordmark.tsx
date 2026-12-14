"use client";
import { useBrand } from "@/lib/brand-store";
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
  tenant = false,
}: {
  height?: number;
  tone?: "default" | "reverse" | "auto";
  className?: string;
  priority?: boolean;
  /** Application surfaces pass tenant to show the organisation's own brand. Marketing and design-system pages never do. */
  tenant?: boolean;
}) {
  const brand = useBrand();
  const width = Math.round(height * RATIO);
  if (tenant && brand && (brand.logos.light || brand.logos.dark || brand.appName)) {
    const dark = tone === "reverse";
    const src = dark ? brand.logos.dark || brand.logos.light : brand.logos.light || brand.logos.dark;
    if (src) {
      const needsChip = dark && !brand.logos.dark;
      // eslint-disable-next-line @next/next/no-img-element
      const image = <img src={src} alt={brand.appName || "Organisation logo"} height={height} style={{ height, width: "auto", maxWidth: height * 6 }} className={className} />;
      if (tone === "auto" && brand.logos.dark && brand.logos.light) return <span className={cn("inline-flex", className)} style={{ height }}><img src={brand.logos.light} alt={brand.appName || "Organisation logo"} style={{ height, width: "auto", maxWidth: height * 6 }} className="dark:hidden" /><img src={brand.logos.dark} alt="" style={{ height, width: "auto", maxWidth: height * 6 }} className="hidden dark:block" /></span>;
      return needsChip ? <span className="inline-flex rounded bg-white p-1">{image}</span> : image;
    }
    return <span className={cn("font-semibold tracking-tight", tone === "reverse" ? "text-white" : "text-fg", className)} style={{ fontSize: Math.max(14, Math.round(height * 0.9)), lineHeight: 1 }}>{brand.appName}</span>;
  }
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

/** "Powered by Opero" credit. Shown for a tenant brand unless their plan allows removing it and they have. */
export function PoweredByOpero({ className }: { className?: string }) {
  const brand = useBrand();
  if (!brand || (!brand.appName && !brand.logos.light && !brand.logos.dark) || !brand.showPoweredByOpero) return null;
  return <p className={cn("text-2xs text-fg-muted", className)}>Powered by Opero</p>;
}
