"use client";
import * as React from "react";
import { useBrand, brandCss, brandName, loadPublicBrand } from "@/lib/brand-store";
import { companyFromLocation } from "@/domain/tenant-address";

/** Applies the current brand to the page: colours, font, tab title and favicon. Renders nothing. Marketing pages are never branded. */
export function BrandRuntime() {
  const brand = useBrand();
  React.useEffect(() => {
    // The company comes from the address only. Nothing the browser remembers from an earlier visit can choose a brand.
    const slug = companyFromLocation(location.pathname, location.search);
    if (slug) void loadPublicBrand(slug);
  }, []);
  React.useEffect(() => {
    let element = document.getElementById("vardren-brand-css") as HTMLStyleElement | null;
    if (!brand) { element?.remove(); return; }
    if (!element) { element = document.createElement("style"); element.id = "vardren-brand-css"; document.head.appendChild(element); }
    element.textContent = brandCss(brand);
    const original = document.title;
    const name = brandName(brand);
    if (brand.appName) document.title = original.replace(/Vardren/g, name);
    const icon = brand.logos.favicon || brand.logos.icon;
    let link = document.querySelector<HTMLLinkElement>("link[data-vardren-brand-icon]");
    if (icon) { if (!link) { link = document.createElement("link"); link.rel = "icon"; link.setAttribute("data-vardren-brand-icon", "1"); document.head.appendChild(link); } link.href = icon; } else link?.remove();
    return () => { document.title = original; };
  }, [brand]);
  return null;
}
