import type { Metadata } from "next";
import { Prototype } from "@/prototype/prototype";

export const metadata: Metadata = { title: "Opero · Clickable prototype" };

export default function PrototypePage() {
  return <Prototype />;
}
