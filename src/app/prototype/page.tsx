import type { Metadata } from "next";
import { Prototype } from "@/prototype/prototype";

export const metadata: Metadata = { title: "Vardren · Sign in", robots: { index: false, follow: false } };

export default function PrototypePage() {
  return <Prototype />;
}
