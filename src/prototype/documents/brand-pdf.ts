import { currentBrand } from "@/lib/brand-store";

/**
 * The published brand's contribution to a generated PDF. Branding only changes the header, footer and logo around the content:
 * the record text, its reference and its status are passed through untouched. Falls back to the old single logo and accent.
 */
export async function brandPdfOptions(fallback: { logoUrl: string; accent?: string; organizationName: string }) {
  const brand = currentBrand();
  const wanted = brand?.logos.light || brand?.logos.dark || "";
  let logo: Uint8Array | null = null;
  for (const url of [wanted, fallback.logoUrl].filter(Boolean)) {
    try { const response = await fetch(url, { credentials: "same-origin" }); if (response.ok) { logo = new Uint8Array(await response.arrayBuffer()); break; } } catch { /* try the next source */ }
  }
  return {
    organizationName: brand?.appName?.trim() || fallback.organizationName,
    logoPng: logo ?? undefined,
    accent: brand?.colours.primary ?? fallback.accent,
    headerText: brand?.documents.headerText || undefined,
    footerText: brand?.documents.footerText || undefined,
    confidentiality: brand?.documents.confidentiality || undefined,
  };
}
