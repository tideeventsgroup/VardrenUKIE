import type { Metadata } from "next";
import { PlatformConsole } from "@/prototype/platform/console";

export const metadata: Metadata = { title: "Opero · Platform Console", robots: { index: false, follow: false } };

export default function PlatformPage() {
  return <PlatformConsole />;
}
