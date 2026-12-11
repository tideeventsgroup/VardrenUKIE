/**
 * Operational environments. Each organisation (or site) runs in one environment,
 * which sets default modules and terminology. Nothing in the UI hardcodes
 * "store", "shift" or "officer": it asks the terminology layer.
 */
export type EnvironmentId =
  | "security-operations" | "retail" | "corporate" | "events" | "door" | "mobile-patrol" | "alarm-response" | "keyholding" | "street-patrol"
  | "community-safety" | "healthcare" | "education" | "transport" | "industrial" | "construction" | "residential"
  | "facilities" | "medical-provision" | "emergency-planning" | "control-room";

export type TermKey =
  | "site" | "sites" | "officer" | "officers" | "shift" | "incident" | "incidents" | "zone" | "subject" | "customer" | "control" | "patrol";

const base: Record<TermKey, string> = {
  site: "Site", sites: "Sites", officer: "Officer", officers: "Officers", shift: "Shift", incident: "Incident", incidents: "Incidents",
  zone: "Area", subject: "Person", customer: "Member of the public", control: "Control room", patrol: "Patrol",
};

export type Environment = { id: EnvironmentId; name: string; description: string; terms: Partial<Record<TermKey, string>>; defaultGroups: string[] };

export const environments: Environment[] = [
  { id: "security-operations", name: "Security operations", description: "Security teams, control rooms and daily occurrence records", terms: {}, defaultGroups: ["core", "intel", "security", "safety"] },
  { id: "retail", name: "Retail security", description: "Stores, shopping centres and retail parks", terms: { site: "Store", sites: "Stores", zone: "Department", customer: "Customer" }, defaultGroups: ["core", "intel", "security", "safety"] },
  { id: "corporate", name: "Corporate security", description: "Offices, campuses and headquarters", terms: { site: "Building", sites: "Buildings", zone: "Floor", customer: "Visitor" }, defaultGroups: ["core", "security", "safety"] },
  { id: "events", name: "Event security", description: "Festivals, stadiums, arenas and venues", terms: { site: "Venue", sites: "Venues", officer: "Steward", officers: "Stewards", zone: "Zone", customer: "Attendee", control: "Event control" }, defaultGroups: ["core", "events", "medical", "security", "safety"] },
  { id: "door", name: "Door supervision", description: "Licensed premises and night-time economy", terms: { site: "Premises", sites: "Premises", officer: "Door supervisor", officers: "Door supervisors", customer: "Patron" }, defaultGroups: ["core", "security", "intel", "medical"] },
  { id: "mobile-patrol", name: "Mobile patrols", description: "Multi-site vehicle patrol routes", terms: { site: "Client site", sites: "Client sites", officer: "Patrol officer", officers: "Patrol officers", patrol: "Route" }, defaultGroups: ["core", "security", "safety"] },
  { id: "alarm-response", name: "Alarm response", description: "Intruder and fire alarm attendance", terms: { site: "Premises", sites: "Premises", officer: "Response officer", officers: "Response officers", incident: "Activation", incidents: "Activations" }, defaultGroups: ["core", "security"] },
  { id: "keyholding", name: "Keyholding", description: "Key custody and attendance", terms: { site: "Premises", sites: "Premises", officer: "Keyholder", officers: "Keyholders" }, defaultGroups: ["core", "security"] },
  { id: "street-patrol", name: "Street patrols", description: "Town centre and business improvement district patrols", terms: { site: "Beat", sites: "Beats", officer: "Patrol officer", officers: "Patrol officers", zone: "Street" }, defaultGroups: ["core", "intel", "safety", "medical"] },
  { id: "community-safety", name: "Community safety", description: "Wardens and community safety teams", terms: { site: "Ward", sites: "Wards", officer: "Warden", officers: "Wardens", customer: "Resident" }, defaultGroups: ["core", "intel", "medical", "safety"] },
  { id: "healthcare", name: "Healthcare security", description: "Hospitals and clinical environments", terms: { site: "Hospital", sites: "Hospitals", zone: "Ward", customer: "Patient or visitor" }, defaultGroups: ["core", "security", "medical", "safety"] },
  { id: "education", name: "Education security", description: "Schools, colleges and universities", terms: { site: "Campus", sites: "Campuses", zone: "Building", customer: "Student or visitor" }, defaultGroups: ["core", "security", "medical", "safety"] },
  { id: "transport", name: "Transport security", description: "Stations, interchanges and depots", terms: { site: "Station", sites: "Stations", zone: "Platform", customer: "Passenger" }, defaultGroups: ["core", "intel", "security", "safety", "medical"] },
  { id: "industrial", name: "Industrial security", description: "Plants, warehouses and logistics", terms: { site: "Facility", sites: "Facilities", zone: "Bay" }, defaultGroups: ["core", "security", "safety"] },
  { id: "construction", name: "Construction security", description: "Construction and development sites", terms: { site: "Project site", sites: "Project sites", zone: "Phase" }, defaultGroups: ["core", "security", "safety"] },
  { id: "residential", name: "Residential security", description: "Residential blocks and estates", terms: { site: "Development", sites: "Developments", zone: "Block", customer: "Resident" }, defaultGroups: ["core", "security", "safety"] },
  { id: "facilities", name: "Facilities management", description: "Integrated FM and front of house", terms: { site: "Building", sites: "Buildings", officer: "Operative", officers: "Operatives", incident: "Occurrence", incidents: "Occurrences" }, defaultGroups: ["core", "safety", "security"] },
  { id: "medical-provision", name: "First aid and medical provision", description: "Event medical and first aid providers", terms: { officer: "Responder", officers: "Responders", control: "Medical control" }, defaultGroups: ["core", "medical", "safety"] },
  { id: "emergency-planning", name: "Emergency planning", description: "Resilience and emergency response teams", terms: { officer: "Responder", officers: "Responders", control: "Emergency coordination centre" }, defaultGroups: ["core", "safety", "events"] },
  { id: "control-room", name: "Control room operations", description: "Remote monitoring and dispatch centres", terms: { officer: "Operator", officers: "Operators" }, defaultGroups: ["core", "security"] },
];

export const envById = (id: EnvironmentId) => environments.find((e) => e.id === id)!;

export function termsFor(env: Environment, overrides: Partial<Record<TermKey, string>> = {}): Record<TermKey, string> {
  return { ...base, ...env.terms, ...overrides };
}
