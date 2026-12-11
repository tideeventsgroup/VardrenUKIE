// Fictional demonstration data. Any resemblance to real people or places is coincidental.
import type { Officer, Site, Shift } from "@/domain/types";

export const officers: Officer[] = [
  { id: "off-001", name: "Daniel Reid", collarNumber: "NRG-4417", siaLicence: "1017 4429 8813 0921", role: "officer", organisationId: "org-northgate" },
  { id: "off-002", name: "Priya Sandhu", collarNumber: "NRG-3082", siaLicence: "1014 7720 1136 5508", role: "supervisor", organisationId: "org-northgate" },
  { id: "off-003", name: "Callum Fraser", collarNumber: "NRG-4520", siaLicence: "1019 3361 0072 4410", role: "officer", organisationId: "org-northgate" },
];

export const sites: Site[] = [
  { id: "site-ql", name: "Queensgate Shopping Centre", code: "QGT", region: "Central Scotland", address: "Queensgate, Glasgow (fictional)" },
  { id: "site-hb", name: "Harbourside Retail Park", code: "HBR", region: "East Scotland", address: "Harbourside, Leith (fictional)" },
];

export const activeShift: Shift = { id: "sh-20261205-4417", officerId: "off-001", siteId: "site-ql", start: "2026-12-05T07:00:00Z", end: "2026-12-05T19:00:00Z", status: "active" };
