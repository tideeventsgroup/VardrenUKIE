import type { FormField, FormSection, FormTemplate } from "./schema";

/* ---------- Reusable building blocks ---------- */
const when = (title = "When and where"): FormSection => ({
  id: "when", title, fields: [
    { id: "occurred", label: "Date and time", type: "datetime", required: true, prefill: "now", hint: "Recorded automatically. Change only if needed." },
    { id: "site", label: "Site", type: "text", required: true, prefill: "site" },
    { id: "location", label: "Exact location", type: "location", required: true, placeholder: "e.g. North entrance, gate C" },
  ],
});
const persons = (title = "Persons involved"): FormSection => ({
  id: "persons", title, fields: [
    { id: "people", label: "Person", type: "repeat", fields: [
      { id: "role", label: "Involvement", type: "select", required: true, options: ["Subject", "Victim", "Witness", "Complainant", "Staff member", "Other"] },
      { id: "name", label: "Name or reference", type: "text", placeholder: "Leave blank if unknown" },
      { id: "description", label: "Description", type: "textarea", placeholder: "Height, build, clothing, distinguishing features" },
      { id: "link", label: "Link to existing record", type: "record-link", hint: "Avoids re-entering details already held." },
    ] },
  ],
});
const narrative = (label = "What happened"): FormSection => ({
  id: "narrative", title: "Account", fields: [
    { id: "narrative", label, type: "textarea", required: true, hint: "Write what you saw, heard and did, in time order. Facts, not opinions." },
  ],
});
const attachments: FormSection = { id: "attachments", title: "Evidence and attachments", fields: [
  { id: "files", label: "Photographs and files", type: "attachment" },
  { id: "related", label: "Related records", type: "record-link" },
] };
const sign = (title = "Declaration"): FormSection => ({ id: "declaration", title, fields: [
  { id: "declaration", label: "I confirm this record is accurate and complete to the best of my knowledge.", type: "toggle", required: true },
  { id: "signature", label: "Signature", type: "signature", required: true },
] });

const simple = (id: string, name: string, category: string, specific: FormField[], opts: Partial<FormTemplate> = {}, extraSections: FormSection[] = []): FormTemplate => ({
  id, name, version: "1.0", category, approval: "supervisor",
  sections: [when(), { id: "details", title: "Details", fields: specific }, ...extraSections, narrative(), attachments, sign()],
  ...opts,
});

const yesNo = ["Yes", "No"];

/* ---------- Medical building blocks ---------- */
const avpu = ["Alert", "Responds to voice", "Responds to pain", "Unresponsive"];
const obsSection: FormSection = { id: "observations", title: "Observations", confidential: true, fields: [
  { id: "obs", label: "Observation set", type: "repeat", fields: [
    { id: "time", label: "Time", type: "time", required: true, prefill: "now" },
    { id: "avpu", label: "AVPU", type: "radio", options: avpu },
    { id: "rr", label: "Respiratory rate", type: "number", unit: "/min" },
    { id: "hr", label: "Pulse rate", type: "number", unit: "bpm" },
    { id: "spo2", label: "SpO₂", type: "number", unit: "%", requires: "medical.clinical" },
    { id: "bp", label: "Blood pressure", type: "text", unit: "mmHg", placeholder: "120/80", requires: "medical.clinical" },
    { id: "temp", label: "Temperature", type: "number", unit: "°C", requires: "medical.clinical" },
    { id: "pain", label: "Pain score", type: "number", unit: "/10", min: 0, max: 10 },
  ] },
] };
const consentSection: FormSection = { id: "consent", title: "Consent", confidential: true, fields: [
  { id: "consentAssess", label: "Consent to assessment", type: "radio", options: ["Given", "Refused", "Unable to obtain"], required: true },
  { id: "consentTreat", label: "Consent to treatment", type: "radio", options: ["Given", "Refused", "Unable to obtain", "Not applicable"] },
  { id: "capacityNote", label: "Relevant capacity concerns", type: "textarea", hint: "Document observations only. A signature is not a determination of capacity." },
  { id: "patientSig", label: "Patient signature", type: "signature" },
] };
const medicalBase = (id: string, name: string, specific: FormField[], extra: FormSection[] = []): FormTemplate => ({
  id, name, version: "2.1", category: "Medical", approval: "clinical", confidential: true,
  sections: [
    when("Incident information"),
    { id: "patient", title: "Patient", confidential: true, fields: [
      { id: "patientName", label: "Patient name", type: "text", placeholder: "Leave blank if unknown" },
      { id: "age", label: "Age or estimated age", type: "number", unit: "years" },
      { id: "idStatus", label: "Identification status", type: "select", options: ["Identified", "Partially identified", "Unidentified"] },
    ] },
    { id: "presentation", title: "Presentation", confidential: true, fields: specific },
    ...extra,
    obsSection,
    { id: "treatment", title: "Care provided", confidential: true, fields: [
      { id: "care", label: "First aid or treatment provided", type: "textarea", required: true, hint: "Record care actually given. This form does not suggest treatment." },
      { id: "equipment", label: "Equipment used", type: "multiselect", options: ["Dressings", "Ice pack", "Oxygen", "AED", "Splint", "Collar", "Blanket", "Other"] },
    ] },
    consentSection,
    { id: "outcome", title: "Outcome", fields: [
      { id: "outcome", label: "Outcome", type: "select", required: true, options: ["First aid provided", "Returned to activity", "Referred for further assessment", "Transferred to ambulance personnel", "Transferred to another medical provider", "Left independently", "Declined treatment", "Other"] },
    ] },
    sign("Responder declaration"),
  ],
});

/* ---------- Template library ---------- */
export const templates: FormTemplate[] = [
  simple("sightings", "Sighting", "Intelligence", [
    { id: "subjectType", label: "Sighting of", type: "radio", options: ["Person", "Vehicle", "Group"], required: true },
    { id: "subjectLink", label: "Known record", type: "record-link" },
    { id: "reg", label: "Registration", type: "text", showIf: { field: "subjectType", equals: "Vehicle" } },
    { id: "basis", label: "Basis of sighting", type: "radio", required: true, options: ["Directly observed", "CCTV", "Reported by third party"], hint: "Third-party reports are recorded as allegations until verified." },
  ]),
  simple("investigations", "Investigation note", "Intelligence", [
    { id: "case", label: "Case", type: "record-link", required: true },
    { id: "type", label: "Activity", type: "select", options: ["Enquiry", "CCTV review", "Interview", "Evidence review", "Other"] },
  ]),
  simple("witness-statement", "Witness statement", "Statements", [
    { id: "witnessName", label: "Witness name", type: "text", required: true },
    { id: "witnessContact", label: "Contact details", type: "text", hint: "Stored separately and restricted." },
    { id: "incident", label: "Related incident", type: "record-link", prefill: "incident" },
  ], {}, []),
  simple("officer-statement", "Officer statement", "Statements", [
    { id: "incident", label: "Related incident", type: "record-link", prefill: "incident" },
    { id: "notebookRef", label: "Notebook references used", type: "record-link" },
  ]),
  simple("police-liaison", "Police liaison record", "Liaison", [
    { id: "force", label: "Police service", type: "text", required: true, placeholder: "e.g. Police Scotland" },
    { id: "ref", label: "Police reference", type: "text" },
    { id: "officerName", label: "Attending officer", type: "text" },
    { id: "info", label: "Information shared", type: "textarea", hint: "Record only what was shared and under which lawful basis." },
    { id: "basis", label: "Sharing basis", type: "select", options: ["Crime prevention and detection", "Vital interests", "Consent", "Legal obligation"] },
  ]),
  simple("lost-found", "Lost and found property", "Property", [
    { id: "kind", label: "Record type", type: "radio", options: ["Found", "Reported lost", "Returned to owner"], required: true },
    { id: "item", label: "Item description", type: "textarea", required: true },
    { id: "value", label: "Estimated value", type: "number", unit: "£" },
    { id: "storage", label: "Storage location", type: "text", showIf: { field: "kind", equals: "Found" } },
    { id: "owner", label: "Owner name", type: "text", showIf: { field: "kind", equals: "Returned to owner" } },
  ]),
  medicalBase("first-aid", "First aid treatment record", [
    { id: "complaint", label: "Chief complaint", type: "text", required: true },
    { id: "mechanism", label: "Mechanism of injury", type: "textarea" },
  ]),
  medicalBase("medical-handover", "Medical handover", [
    { id: "template", label: "Handover format", type: "radio", options: ["ATMIST", "SBAR"], required: true },
    { id: "receiving", label: "Receiving clinician or service", type: "text", required: true },
  ]),
  medicalBase("patient-refusal", "Patient refusal record", [
    { id: "refused", label: "Refused", type: "multiselect", required: true, options: ["Assessment", "Treatment", "Transport", "Observations"] },
    { id: "advice", label: "Information given to the patient", type: "textarea", required: true },
    { id: "witness", label: "Witness name", type: "text" },
  ]),
  simple("safeguarding", "Safeguarding report", "Safeguarding", [
    { id: "concernFor", label: "Concern relates to", type: "radio", options: ["Child (under 18)", "Adult at risk"], required: true },
    { id: "category", label: "Category of concern", type: "multiselect", options: ["Physical", "Sexual", "Emotional", "Neglect", "Exploitation", "Self-harm", "Domestic abuse", "Other"] },
    { id: "immediateRisk", label: "Is anyone at immediate risk?", type: "radio", options: yesNo, required: true },
    { id: "riskInfo", label: "Immediate risk detail", type: "info", hint: "If anyone is at immediate risk, call 999 now and inform your supervisor.", showIf: { field: "immediateRisk", equals: "Yes" } },
    { id: "lead", label: "Designated safeguarding lead informed", type: "toggle" },
  ], { confidential: true, approval: "supervisor" }),
  simple("missing-person", "Missing person", "Safeguarding", [
    { id: "name", label: "Name", type: "text", required: true },
    { id: "age", label: "Age", type: "number" },
    { id: "vulnerable", label: "Considered vulnerable", type: "radio", options: yesNo, required: true },
    { id: "lastSeen", label: "Last seen (time and place)", type: "text", required: true },
    { id: "description", label: "Description and clothing", type: "textarea", required: true },
    { id: "reporter", label: "Reported by", type: "text" },
    { id: "police", label: "Police informed", type: "toggle" },
    { id: "found", label: "Status", type: "select", options: ["Search in progress", "Found safe", "Handed to police", "Stood down"] },
  ]),
  simple("welfare-check", "Welfare check", "Safeguarding", [
    { id: "who", label: "Person checked", type: "text" },
    { id: "trigger", label: "Reason for check", type: "select", options: ["Request from member of public", "Observed concern", "Scheduled check", "Intoxication", "Other"] },
    { id: "condition", label: "Condition observed", type: "radio", options: ["No concerns", "Some concerns", "Significant concerns"], required: true },
    { id: "referral", label: "Referred to", type: "multiselect", options: ["First aid", "Welfare team", "Friends or family", "Police", "Ambulance", "None"], showIf: { field: "condition", in: ["Some concerns", "Significant concerns"] } },
  ]),
  simple("mental-health", "Mental health concern", "Safeguarding", [
    { id: "presentation", label: "What was observed", type: "textarea", required: true },
    { id: "risk", label: "Risk to self or others indicated", type: "radio", options: yesNo, required: true },
    { id: "riskInfo", label: "Risk", type: "info", hint: "If there is immediate risk to life, call 999.", showIf: { field: "risk", equals: "Yes" } },
    { id: "support", label: "Support provided or arranged", type: "textarea" },
  ], { confidential: true }),
  simple("accident", "Accident report", "Health and safety", [
    { id: "injured", label: "Was anyone injured?", type: "radio", options: yesNo, required: true },
    { id: "injuredType", label: "Injured person", type: "select", options: ["Employee", "Contractor", "Member of the public"], showIf: { field: "injured", equals: "Yes" } },
    { id: "body", label: "Injury location", type: "body-diagram", showIf: { field: "injured", equals: "Yes" } },
    { id: "riddor", label: "Potentially reportable under RIDDOR", type: "toggle", hint: "Flags the record for RIDDOR review by a supervisor. Does not submit a report." },
  ]),
  simple("injury", "Injury report", "Health and safety", [
    { id: "injuredType", label: "Injured person", type: "select", required: true, options: ["Employee", "Contractor", "Member of the public"] },
    { id: "body", label: "Injury location", type: "body-diagram", required: true },
    { id: "firstAid", label: "First aid given", type: "toggle" },
    { id: "riddor", label: "Potentially reportable under RIDDOR", type: "toggle" },
  ]),
  // Security operations
  simple("access-control", "Access control record", "Security", [
    { id: "point", label: "Access point", type: "select", required: true, options: ["Main entrance", "Staff entrance", "Loading bay", "Car park barrier", "Server room"] },
    { id: "action", label: "Action", type: "radio", options: ["Access granted", "Access refused", "Fault reported", "Door held/forced"], required: true },
    { id: "credential", label: "Credential or pass number", type: "text" },
  ]),
  simple("visitors", "Visitor sign-in", "Security", [
    { id: "visitor", label: "Visitor name", type: "text", required: true },
    { id: "company", label: "Company", type: "text" },
    { id: "host", label: "Host", type: "text", required: true },
    { id: "pass", label: "Pass issued", type: "text" },
    { id: "out", label: "Signed out", type: "datetime" },
  ]),
  simple("keys", "Key issue and return", "Security", [
    { id: "keySet", label: "Key set", type: "select", required: true, options: ["KS-01 Main doors", "KS-02 Plant room", "KS-03 Roof access", "KS-07 Car park", "KS-12 Comms room"] },
    { id: "action", label: "Action", type: "radio", options: ["Issued", "Returned", "Reported missing"], required: true },
    { id: "holder", label: "Issued to", type: "text", showIf: { field: "action", equals: "Issued" } },
  ]),
  simple("alarm-response", "Alarm activation", "Security", [
    { id: "alarmType", label: "Alarm type", type: "select", required: true, options: ["Intruder", "Fire", "Panic", "Hold-up", "Environmental", "Technical"] },
    { id: "zone", label: "Zone or panel reference", type: "text" },
    { id: "arrival", label: "Arrival time", type: "time" },
    { id: "cause", label: "Cause", type: "select", options: ["Genuine", "False alarm: equipment", "False alarm: user", "Unknown"] },
    { id: "secured", label: "Premises secured on departure", type: "toggle" },
  ]),
  simple("mobile-response", "Mobile response attendance", "Security", [
    { id: "callType", label: "Attendance type", type: "select", options: ["Alarm response", "Lock-up", "Unlock", "Welfare check", "Patrol visit", "Client request"] },
    { id: "vehicle", label: "Vehicle", type: "select", options: ["MR-01 Ford Transit", "MR-02 Skoda Octavia", "MR-03 Vauxhall Vivaro"] },
    { id: "arrival", label: "Arrival time", type: "time" },
    { id: "departure", label: "Departure time", type: "time" },
  ]),
  simple("physical-intervention", "Physical intervention report", "Security", [
    { id: "reason", label: "Reason force was necessary", type: "textarea", required: true },
    { id: "techniques", label: "Techniques used", type: "multiselect", required: true, options: ["Guiding hold", "Escort", "Restraint (standing)", "Restraint (seated)", "Disengagement", "Other"] },
    { id: "duration", label: "Duration", type: "number", unit: "minutes" },
    { id: "injuries", label: "Any injuries?", type: "radio", options: yesNo, required: true },
    { id: "body", label: "Injury location", type: "body-diagram", showIf: { field: "injuries", equals: "Yes" } },
    { id: "bwv", label: "Body-worn video recorded", type: "toggle" },
    { id: "staff", label: "Other staff involved", type: "repeat", fields: [{ id: "n", label: "Name and collar number", type: "text" }] },
  ], { approval: "supervisor" }, [persons()]),
  simple("ejection", "Ejection report", "Security", [
    { id: "reason", label: "Reason for ejection", type: "select", required: true, options: ["Intoxication", "Violent behaviour", "Abusive behaviour", "Drugs", "Breach of conditions of entry", "Other"] },
    { id: "force", label: "Was physical intervention required?", type: "radio", options: yesNo, required: true },
    { id: "piLink", label: "Physical intervention report", type: "record-link", showIf: { field: "force", equals: "Yes" }, hint: "A physical intervention report is required." },
    { id: "welfare", label: "Welfare considered before ejection", type: "toggle", required: true },
  ], {}, [persons("Person ejected")]),
  simple("refusal-entry", "Refusal of entry", "Security", [
    { id: "reason", label: "Reason", type: "select", required: true, options: ["Intoxication", "Under age / no ID", "Dress code", "Previously excluded", "Capacity", "Other"] },
    { id: "idSeen", label: "ID inspected", type: "toggle" },
  ]),
  simple("search-record", "Search record", "Security", [
    { id: "type", label: "Search type", type: "select", required: true, options: ["Bag search", "Person search (consensual)", "Vehicle search"] },
    { id: "consent", label: "Consent obtained", type: "toggle", required: true },
    { id: "found", label: "Items found", type: "radio", options: ["Nothing", "Prohibited item", "Suspected controlled substance", "Weapon"], required: true },
    { id: "itemInfo", label: "Handling", type: "info", hint: "Weapons and suspected controlled substances must be handed to police. Do not test or open.", showIf: { field: "found", in: ["Suspected controlled substance", "Weapon"] } },
  ]),
  simple("lock-unlock", "Lock and unlock procedure", "Security", [
    { id: "proc", label: "Procedure", type: "radio", options: ["Unlock", "Lock-up"], required: true },
    { id: "checks", label: "Checks completed", type: "checklist", options: ["All doors secured", "Windows closed", "Alarm set", "Lights off", "No persons on premises", "Gates locked"] },
    { id: "alarmCode", label: "Alarm set confirmation", type: "text" },
  ]),
  simple("equipment", "Equipment sign-out", "Security", [
    { id: "item", label: "Equipment", type: "select", required: true, options: ["Radio R-14", "Radio R-15", "BWV camera C-03", "BWV camera C-07", "Torch", "Hi-vis", "Defibrillator AED-2"] },
    { id: "action", label: "Action", type: "radio", options: ["Signed out", "Returned", "Fault reported"], required: true },
    { id: "fault", label: "Fault description", type: "textarea", showIf: { field: "action", equals: "Fault reported" } },
  ]),
  simple("vehicle-inspection", "Vehicle inspection", "Security", [
    { id: "vehicle", label: "Vehicle", type: "select", required: true, options: ["MR-01 Ford Transit", "MR-02 Skoda Octavia", "MR-03 Vauxhall Vivaro"] },
    { id: "mileage", label: "Mileage", type: "number" },
    { id: "checks", label: "Checks", type: "checklist", options: ["Tyres", "Lights", "Fluids", "Bodywork", "First aid kit", "Fire extinguisher", "Fuel above quarter"] },
    { id: "defects", label: "Defects found", type: "radio", options: yesNo, required: true },
    { id: "defectInfo", label: "Defect details", type: "textarea", showIf: { field: "defects", equals: "Yes" } },
  ]),
  // Safety
  simple("health-safety", "Health and safety observation", "Health and safety", [
    { id: "type", label: "Observation", type: "select", options: ["Unsafe act", "Unsafe condition", "Good practice"], required: true },
    { id: "action", label: "Immediate action taken", type: "textarea" },
  ]),
  simple("near-miss", "Near miss", "Health and safety", [
    { id: "potential", label: "Potential outcome", type: "select", required: true, options: ["Minor injury", "Serious injury", "Property damage", "Environmental"] },
    { id: "action", label: "Action taken to make safe", type: "textarea" },
  ]),
  simple("hazard", "Hazard report", "Health and safety", [
    { id: "hazardType", label: "Hazard", type: "select", required: true, options: ["Slip or trip", "Obstruction", "Electrical", "Fire risk", "Structural", "Spillage", "Other"] },
    { id: "severity", label: "Severity", type: "radio", options: ["Low", "Medium", "High"], required: true },
    { id: "made", label: "Area made safe", type: "toggle" },
    { id: "plan", label: "Site plan location", type: "site-diagram" },
  ]),
  simple("risk-assessment", "Dynamic risk assessment", "Health and safety", [
    { id: "activity", label: "Activity or situation", type: "text", required: true },
    { id: "hazards", label: "Hazards", type: "repeat", fields: [
      { id: "h", label: "Hazard", type: "text" },
      { id: "likelihood", label: "Likelihood (1–5)", type: "number", min: 1, max: 5 },
      { id: "severity", label: "Severity (1–5)", type: "number", min: 1, max: 5 },
      { id: "controls", label: "Controls", type: "text" },
    ] },
  ]),
  simple("fire-safety", "Fire safety check", "Fire", [
    { id: "checks", label: "Checks", type: "checklist", options: ["Fire exits clear", "Fire doors closed", "Extinguishers present and in date", "Call points unobstructed", "Emergency lighting tested", "Assembly point clear"] },
    { id: "defects", label: "Defects found", type: "radio", options: yesNo, required: true },
  ]),
  simple("evacuation", "Evacuation record", "Emergency", [
    { id: "trigger", label: "Trigger", type: "select", required: true, options: ["Fire alarm", "Bomb threat", "Gas leak", "Drill", "Other"] },
    { id: "start", label: "Evacuation started", type: "time", required: true },
    { id: "complete", label: "All clear given", type: "time" },
    { id: "roll", label: "Roll call complete", type: "toggle" },
    { id: "zones", label: "Zones cleared", type: "checklist", options: ["Zone A", "Zone B", "Zone C", "Car park", "Plant rooms"] },
  ]),
  simple("site-inspection", "Site inspection", "Compliance", [
    { id: "areas", label: "Areas inspected", type: "checklist", options: ["Perimeter", "Entrances", "CCTV coverage", "Lighting", "Fire equipment", "Welfare facilities", "Signage"] },
    { id: "issues", label: "Issues identified", type: "repeat", fields: [{ id: "i", label: "Issue", type: "text" }, { id: "p", label: "Priority", type: "select", options: ["Low", "Medium", "High"] }] },
  ]),
  simple("equipment-inspection", "Equipment inspection", "Compliance", [
    { id: "item", label: "Equipment", type: "select", required: true, options: ["AED-1", "AED-2", "Trauma kit TK-1", "Evac chair EC-1", "Fire extinguishers (block)"] },
    { id: "result", label: "Result", type: "radio", options: ["Pass", "Fail", "Pass with advisory"], required: true },
    { id: "nextDue", label: "Next inspection due", type: "date" },
  ]),
  simple("riddor", "RIDDOR review", "Compliance", [
    { id: "source", label: "Source record", type: "record-link", required: true },
    { id: "category", label: "Possible category", type: "select", options: ["Specified injury", "Over-7-day incapacitation", "Non-worker taken to hospital", "Dangerous occurrence", "Occupational disease", "Not reportable"] },
    { id: "decision", label: "Reviewer decision", type: "radio", options: ["Report to HSE", "Not reportable", "Further information required"], required: true },
    { id: "rationale", label: "Rationale", type: "textarea", required: true, hint: "Vardren records the decision only; it does not submit to the HSE." },
  ], { approval: "supervisor" }),
  simple("compliance", "Compliance check", "Compliance", [
    { id: "area", label: "Area", type: "select", options: ["SIA licence checks", "Assignment instructions read", "Uniform and equipment", "Training records", "Shift patterns"] },
    { id: "result", label: "Result", type: "radio", options: ["Compliant", "Non-compliant", "Partially compliant"], required: true },
  ]),
  // Events
  simple("accreditation", "Accreditation check", "Events", [
    { id: "pass", label: "Pass number", type: "text", required: true },
    { id: "zone", label: "Zone requested", type: "select", options: ["Front of stage", "Backstage", "Production", "Hospitality", "All areas"] },
    { id: "result", label: "Result", type: "radio", options: ["Valid", "Invalid zone", "Expired", "Suspected counterfeit"], required: true },
  ]),
  simple("event-safety-report", "Event safety report", "Events", [
    { id: "phase", label: "Event phase", type: "select", options: ["Build", "Ingress", "Show", "Egress", "Break"] },
    { id: "crowd", label: "Crowd condition", type: "radio", options: ["Normal", "Busy", "Congested", "Critical"], required: true },
    { id: "issues", label: "Safety issues", type: "textarea" },
  ]),
  simple("emergency-escalation", "Emergency escalation", "Events", [
    { id: "level", label: "Escalation level", type: "radio", options: ["Level 1: local", "Level 2: event control", "Level 3: multi-agency"], required: true },
    { id: "services", label: "Services requested", type: "multiselect", options: ["Police", "Ambulance", "Fire", "Event medical", "Event safety officer"] },
    { id: "plan", label: "Location on site plan", type: "site-diagram" },
  ]),
  simple("event-debrief", "Event debrief", "Events", [
    { id: "went", label: "What went well", type: "textarea" },
    { id: "improve", label: "What could improve", type: "textarea" },
    { id: "actions", label: "Actions", type: "repeat", fields: [{ id: "a", label: "Action", type: "text" }, { id: "o", label: "Owner", type: "text" }] },
  ]),
];

/** Dedicated medical forms (documentation tools, not treatment instructions). */
const medForms: [string, string, FormField[]][] = [
  ["med-general", "General first aid incident", [{ id: "complaint", label: "Chief complaint", type: "text", required: true }]],
  ["med-emergency", "Medical emergency", [{ id: "complaint", label: "Chief complaint", type: "text", required: true }, { id: "ambulance", label: "Ambulance requested", type: "toggle" }]],
  ["med-cardiac", "Cardiac arrest documentation", [
    { id: "collapse", label: "Time of collapse (if known)", type: "time" },
    { id: "witnessed", label: "Witnessed", type: "radio", options: yesNo },
    { id: "cprStart", label: "CPR started", type: "time", required: true },
    { id: "aedOn", label: "AED applied", type: "time" },
    { id: "shocks", label: "Shocks delivered", type: "number" },
    { id: "rosc", label: "Return of spontaneous circulation", type: "radio", options: ["Yes", "No", "Unknown"] },
  ]],
  ["med-aed", "AED usage", [{ id: "aed", label: "AED unit", type: "select", options: ["AED-1", "AED-2", "AED-3"], required: true }, { id: "shocks", label: "Shocks delivered", type: "number" }, { id: "pads", label: "Pads replaced", type: "toggle" }]],
  ["med-head", "Head injury", [{ id: "loc", label: "Loss of consciousness reported", type: "radio", options: ["Yes", "No", "Unknown"] }, { id: "mechanism", label: "Mechanism", type: "textarea" }, { id: "body", label: "Injury location", type: "body-diagram" }]],
  ["med-fall", "Fall", [{ id: "height", label: "Approximate height of fall", type: "text" }, { id: "surface", label: "Surface", type: "text" }, { id: "body", label: "Injury location", type: "body-diagram" }]],
  ["med-burn", "Burn", [{ id: "cause", label: "Cause", type: "select", options: ["Thermal", "Chemical", "Electrical", "Friction", "Sun"] }, { id: "body", label: "Location", type: "body-diagram" }, { id: "cooled", label: "Cooled with water (minutes)", type: "number" }]],
  ["med-bleeding", "Bleeding", [{ id: "body", label: "Location", type: "body-diagram" }, { id: "control", label: "Control measures", type: "multiselect", options: ["Direct pressure", "Dressing", "Haemostatic dressing", "Tourniquet"] }]],
  ["med-allergy", "Allergic reaction", [{ id: "trigger", label: "Suspected trigger (reported)", type: "text" }, { id: "autoinjector", label: "Patient's own auto-injector used", type: "radio", options: yesNo }]],
  ["med-seizure", "Seizure", [{ id: "start", label: "Seizure start", type: "time" }, { id: "end", label: "Seizure end", type: "time" }, { id: "history", label: "Known history (reported)", type: "radio", options: ["Yes", "No", "Unknown"] }]],
  ["med-overdose", "Suspected overdose", [{ id: "substance", label: "Substance reported", type: "text" }, { id: "source", label: "Information from", type: "radio", options: ["Patient", "Friend", "Observed", "Unknown"] }]],
  ["med-heat", "Heat-related illness", [{ id: "env", label: "Environment", type: "text" }, { id: "fluids", label: "Fluids given", type: "toggle" }]],
  ["med-cold", "Cold-related illness", [{ id: "env", label: "Environment", type: "text" }, { id: "warming", label: "Passive warming", type: "toggle" }]],
  ["med-breathing", "Breathing difficulty", [{ id: "onset", label: "Onset", type: "select", options: ["Sudden", "Gradual"] }, { id: "inhaler", label: "Patient's own inhaler used", type: "radio", options: yesNo }]],
  ["med-mh-crisis", "Mental health crisis", [{ id: "observed", label: "What was observed", type: "textarea", required: true }, { id: "risk", label: "Risk to self or others", type: "radio", options: yesNo }]],
  ["med-equip-check", "Medical equipment inspection", [{ id: "kit", label: "Kit", type: "select", options: ["Grab bag 1", "Grab bag 2", "AED-1", "Oxygen O2-1"] }, { id: "checks", label: "Checks", type: "checklist", options: ["Seals intact", "In date", "Battery/pads OK", "Restocked"] }]],
  ["med-team-handover", "Medical team shift handover", [{ id: "open", label: "Open patients", type: "number" }, { id: "notes", label: "Handover notes", type: "textarea" }]],
];
for (const [id, name, fields] of medForms) templates.push(medicalBase(id, name, fields));

export const templateById = (id: string) => templates.find((t) => t.id === id);
