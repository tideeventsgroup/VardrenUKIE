/** Roles, qualifications and capabilities. The launcher and every screen gate on capabilities, never on role names. */
export type Capability =
  | "ops.core"          // notebook, incidents, tasks, briefings, search
  | "ops.supervise"     // review and approve records, handover
  | "intel.read" | "intel.write" | "intel.approve"
  | "records.persons"   // person and vehicle records (criminal offence data)
  | "evidence"          // digital evidence
  | "security.ops"      // access control, ejections, physical intervention, search records
  | "safety"            // H&S, hazards, inspections
  | "events"            // event operations
  | "medical.firstaid"  // first aid records, basic observations
  | "medical.clinical"  // full ePRF, advanced observations (GCS, BP, glucose)
  | "medical.medication"// medication administration
  | "medical.review"    // clinical review and audit
  | "command"           // control room / dispatch
  | "reports"
  | "admin";

export type Qualification = "SIA Security Guarding" | "SIA Door Supervision" | "SIA CCTV" | "First Aid at Work" | "FREC 3" | "FREC 4" | "Registered Paramedic" | "Registered Nurse" | "NEBOSH" | "None";

export type RoleId =
  | "security-officer" | "retail-crime-officer" | "door-supervisor" | "mobile-response" | "event-steward" | "event-security"
  | "first-aider" | "medical-responder" | "paramedic" | "control-operator" | "dispatcher" | "supervisor" | "ops-manager"
  | "clinical-lead" | "org-admin" | "operations-director" | "regional-manager" | "site-manager" | "intelligence-reviewer" | "investigator";

export type Role = { id: RoleId; name: string; caps: Capability[]; qualifications: Qualification[]; surface: "mobile" | "command" | "portal" };

const core: Capability[] = ["ops.core", "safety"];
export const roles: Role[] = [
  { id: "security-officer", name: "Security Officer", caps: [...core, "security.ops", "intel.read", "evidence", "medical.firstaid"], qualifications: ["SIA Security Guarding", "First Aid at Work"], surface: "mobile" },
  { id: "retail-crime-officer", name: "Retail Crime Officer", caps: [...core, "security.ops", "intel.read", "intel.write", "records.persons", "evidence"], qualifications: ["SIA Security Guarding"], surface: "mobile" },
  { id: "door-supervisor", name: "Door Supervisor", caps: [...core, "security.ops", "intel.read", "medical.firstaid", "evidence"], qualifications: ["SIA Door Supervision", "First Aid at Work"], surface: "mobile" },
  { id: "mobile-response", name: "Mobile Response Officer", caps: [...core, "security.ops", "intel.read", "evidence"], qualifications: ["SIA Security Guarding"], surface: "mobile" },
  { id: "event-steward", name: "Event Steward", caps: ["ops.core", "events", "safety"], qualifications: ["None"], surface: "mobile" },
  { id: "event-security", name: "Event Security Officer", caps: [...core, "events", "security.ops", "intel.read", "medical.firstaid"], qualifications: ["SIA Door Supervision", "First Aid at Work"], surface: "mobile" },
  { id: "first-aider", name: "First Aider", caps: ["ops.core", "medical.firstaid", "safety", "events"], qualifications: ["First Aid at Work"], surface: "mobile" },
  { id: "medical-responder", name: "Medical Responder", caps: ["ops.core", "medical.firstaid", "medical.clinical", "safety", "events"], qualifications: ["FREC 4"], surface: "mobile" },
  { id: "paramedic", name: "Paramedic", caps: ["ops.core", "medical.firstaid", "medical.clinical", "medical.medication", "safety", "events"], qualifications: ["Registered Paramedic"], surface: "mobile" },
  { id: "control-operator", name: "Control Room Operator", caps: ["ops.core", "command", "intel.read", "safety", "events"], qualifications: ["SIA CCTV"], surface: "command" },
  { id: "dispatcher", name: "Dispatcher", caps: ["ops.core", "command", "events", "safety"], qualifications: ["None"], surface: "command" },
  { id: "supervisor", name: "Supervisor", caps: [...core, "ops.supervise", "security.ops", "intel.read", "intel.write", "intel.approve", "records.persons", "evidence", "events", "medical.firstaid", "reports"], qualifications: ["SIA Security Guarding", "First Aid at Work"], surface: "mobile" },
  { id: "ops-manager", name: "Operations Manager", caps: [...core, "ops.supervise", "security.ops", "intel.read", "intel.write", "intel.approve", "records.persons", "evidence", "events", "command", "reports"], qualifications: ["SIA Security Guarding", "NEBOSH"], surface: "portal" },
  { id: "clinical-lead", name: "Clinical Lead", caps: ["ops.core", "medical.firstaid", "medical.clinical", "medical.medication", "medical.review", "events", "reports"], qualifications: ["Registered Paramedic"], surface: "mobile" },
  { id: "operations-director", name: "Operations Director", caps: [...core, "ops.supervise", "security.ops", "intel.read", "intel.write", "intel.approve", "records.persons", "evidence", "events", "command", "reports"], qualifications: ["None"], surface: "portal" },
  { id: "regional-manager", name: "Regional Operations Manager", caps: [...core, "ops.supervise", "security.ops", "intel.read", "intel.write", "intel.approve", "records.persons", "evidence", "events", "command", "reports"], qualifications: ["None"], surface: "portal" },
  { id: "site-manager", name: "Site Manager", caps: [...core, "ops.supervise", "security.ops", "intel.read", "intel.write", "records.persons", "evidence", "events", "reports"], qualifications: ["None"], surface: "portal" },
  { id: "intelligence-reviewer", name: "Intelligence Reviewer", caps: ["ops.core", "intel.read", "intel.write", "intel.approve", "records.persons", "reports"], qualifications: ["None"], surface: "portal" },
  { id: "investigator", name: "Investigator", caps: [...core, "ops.supervise", "intel.read", "intel.write", "records.persons", "evidence", "reports"], qualifications: ["None"], surface: "portal" },
  { id: "org-admin", name: "Organisation Administrator", caps: ["ops.core", "admin", "reports", "ops.supervise"], qualifications: ["None"], surface: "portal" },
];
export const roleById = (id: RoleId) => roles.find((r) => r.id === id)!;
export const can = (role: Role, cap: Capability) => role.caps.includes(cap);
