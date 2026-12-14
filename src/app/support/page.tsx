import type { Metadata } from "next";
import { SupportEntry } from "@/prototype/platform/support-entry";

export const metadata: Metadata = { title: "Vardren · Support access", robots: { index: false, follow: false } };
export default function SupportPage() { return <SupportEntry />; }
