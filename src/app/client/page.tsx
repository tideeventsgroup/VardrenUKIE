import type { Metadata } from "next";
import { ClientPage } from "./client-page";
export const metadata: Metadata = { title: "Site updates", referrer: "no-referrer", robots: { index: false, follow: false } };
export default function Page() { return <ClientPage />; }
