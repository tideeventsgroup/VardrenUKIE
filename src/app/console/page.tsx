import type { Metadata } from "next";
import { PlatformConsole } from "@/prototype/platform/console";

export const metadata: Metadata = { title: "Vardren · Platform Console", robots: { index: false, follow: false } };

export default function ConsolePage() {
  return <PlatformConsole />;
}
