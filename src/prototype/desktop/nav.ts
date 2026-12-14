import type { PortalSection } from "@/components/shell/top-nav";
import { launcherEntries } from "../portal/app-launcher";

/** One navigable destination in Vardren Desktop. Derived from the shared catalogue so Desktop, command menu and Mobile agree. */
export type DeskEntry = (typeof launcherEntries)[number];
export type DeskGroup = { id: string; label: string; ids: string[] };

/** Sidebar groups. Order is operational priority, not alphabetical. */
export const deskGroups: DeskGroup[] = [
  { id: "workspace", label: "Workspace", ids: ["home", "incidents", "occurrence", "chat"] },
  { id: "operations", label: "Operations", ids: ["control", "patrols", "welfare", "briefings", "intelligence"] },
  { id: "records", label: "Records", ids: ["statements", "evidence", "cases", "exclusions", "medical", "forms", "clients"] },
  { id: "insight", label: "Insight", ids: ["insights", "codes"] },
  { id: "admin", label: "Administration", ids: ["admin", "devices"] },
];

export const entryAllowed = (entry: DeskEntry, visible: readonly PortalSection[], can: (capability: string) => boolean) =>
  !entry.mobile && (!entry.section || visible.includes(entry.section)) && (!entry.needs || entry.needs(can));
