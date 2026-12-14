import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Prototype } from "@/prototype/prototype";
import { isCompanyAddress } from "@/domain/tenant-address";

export const metadata: Metadata = { title: "Vardren · Sign in", robots: { index: false, follow: false } };

async function Company({ params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  if (!isCompanyAddress(org)) notFound();
  return <Prototype />;
}

/** A company's own sign-in and workspace address. Unknown or reserved names are a plain 404, so the address cannot be used to list companies. */
export default function CompanyPage({ params }: { params: Promise<{ org: string }> }) {
  return <Suspense fallback={null}><Company params={params} /></Suspense>;
}
