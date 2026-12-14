import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Prototype } from "@/prototype/prototype";
import { isCompanyAddress } from "@/domain/tenant-address";
import { isAppId } from "@/config/suite/apps";

export const metadata: Metadata = { title: "Vardren · Sign in", robots: { index: false, follow: false } };

async function Company({ params }: { params: Promise<{ org: string; app?: string[] }> }) {
  const { org, app } = await params;
  if (!isCompanyAddress(org)) notFound();
  // /<company>/<application>[/<section>]. The names are navigation only: what a person may open is decided on the server.
  if (app?.length && (app.length > 2 || !isAppId(app[0]) || (app[1] && !/^[a-z0-9-]{1,40}$/.test(app[1])))) notFound();
  return <Prototype />;
}

/** A company's own sign-in and workspace address, and each application inside it. Unknown or reserved names are a plain 404, so the address cannot be used to list companies. */
export default function CompanyPage({ params }: { params: Promise<{ org: string; app?: string[] }> }) {
  return <Suspense fallback={null}><Company params={params} /></Suspense>;
}
