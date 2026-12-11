export type DocumentStatus = "draft" | "published";
export type OperationalDocument = {
  id: string; ref: string; title: string; kind: string; content: string;
  status: DocumentStatus; siteId?: string; sourceRef?:string; attachment?:{path:string;name:string;type:string;size:number;sha256:string}; templateId: string; updatedAt: string; updatedBy: string;
};
export type DocumentTemplate = { id: string; name: string; description: string; sections: string[] };
export const documentTemplates: DocumentTemplate[] = [
  {id:"assignment-instructions",name:"Assignment instructions",description:"Set out responsibilities and site arrangements.",sections:["Purpose and scope","Site details and contacts","Duties and patrols","Access and equipment","Incident reporting and escalation","Handover arrangements"]},
  {id:"operating-procedure",name:"Operating procedure",description:"Describe a repeatable operational task.",sections:["Purpose and scope","Responsibilities","Equipment and preparation","Procedure","Exceptions and escalation","Review and approval"]},
  {id:"risk-assessment",name:"Risk assessment",description:"Record hazards, controls and review arrangements.",sections:["Activity and location","People affected","Hazards and potential harm","Existing controls","Further action and owner","Review date"]},
  {id:"emergency-plan",name:"Emergency response plan",description:"Document local response and communication arrangements.",sections:["Purpose and scope","Emergency contacts","Initial response","Evacuation and assembly","Communication and escalation","Training and review"]},
  {id:"briefing",name:"Operational briefing",description:"Prepare information for an incoming team.",sections:["Date, site and team","Situation and objectives","Key risks and controls","Tasks and responsibilities","Communications","Questions and handover"]},
  {id:"blank",name:"Blank document",description:"Start with an empty document.",sections:[]},
];
const prompts:Record<string,string>={
  "Purpose and scope":"[Describe the purpose, location and who this applies to.]",
  "Site details and contacts":"[Enter the site address, control room and responsible contacts.]",
  "Duties and patrols":"[Set out duties, patrol routes and frequency.]",
  "Access and equipment":"[List access arrangements, keys and equipment.]",
  "Incident reporting and escalation":"[Explain reporting routes and escalation contacts.]",
  "Handover arrangements":"[Record what incoming staff must be told and given.]",
  "Responsibilities":"[Identify the people responsible for each task.]",
  "Equipment and preparation":"[List equipment, checks and preparation required.]",
  "Procedure":"[Enter the steps in the order they should be carried out.]",
  "Exceptions and escalation":"[Explain what to do when the procedure cannot be followed.]",
  "Review and approval":"[Record the owner, approval and next review date.]",
  "Activity and location":"[Describe the activity and where it takes place.]",
  "People affected":"[Identify the people who may be affected.]",
  "Hazards and potential harm":"[List hazards and the harm they could cause.]",
  "Existing controls":"[Describe existing measures and their effectiveness.]",
  "Further action and owner":"[Record actions, responsible people and target dates.]",
  "Review date":"[Enter the review date and assessor.]",
  "Emergency contacts":"[Enter current emergency and internal contact details.]",
  "Initial response":"[Describe initial actions and who coordinates them.]",
  "Evacuation and assembly":"[Enter routes, assembly points and accessibility arrangements.]",
  "Communication and escalation":"[Describe how staff, emergency services and management are contacted.]",
  "Training and review":"[Record training, exercises, ownership and review date.]",
  "Date, site and team":"[Enter the date, location and team receiving this briefing.]",
  "Situation and objectives":"[Summarise the situation and operational objectives.]",
  "Key risks and controls":"[List the relevant risks and agreed controls.]",
  "Tasks and responsibilities":"[Assign tasks and identify the person responsible.]",
  "Communications":"[Enter channels, call signs and escalation contacts.]",
  "Questions and handover":"[Record questions, outstanding issues and handover details.]",
};
export const templateContent = (template: DocumentTemplate) => template.sections.map((section) => `${section}\n${prompts[section] ?? "[Enter details.]"}\n`).join("\n");
