import type { OperoServices } from "../contracts";
import type { Evidence } from "./data/ops";
import { officers, sites, activeShift } from "./data/people";
import { evidence, incidents, channels, messages, occurrences } from "./data/ops";
import { defaultAdminSettings } from "@/domain/admin";
import { addLocalChatFile, localChatFileUrl } from "./local-files";

const mockLinks:{id:string;channel:string;label:string;expires:string;revoked:boolean;createdBy:string;createdAt:string}[]=[];
const latency = (ms = 250) => new Promise((r) => setTimeout(r, ms));

export const mockServices: OperoServices = {
  admin:{
    async get(){return {settings:defaultAdminSettings(),revision:0,organization:{id:"org-meridian",name:"Meridian Operations Group",slug:"meridian"}};},
    async save(input){return {settings:input.settings,revision:input.revision+1,organization:{id:"org-meridian",name:input.name,slug:"meridian"}};},
    async preferences(){return {preferences:defaultAdminSettings(),officer:officers[0],sites,organizationName:"Meridian Operations Group"};},
    async action<T>(){return [] as T;},
  },
  documents: { async history(){return [];},async fileUrl(){throw new Error("File downloads require the live workspace.");},async upload(){throw new Error("File uploads require the live workspace.");} },
  occurrences: { async recent(){return occurrences;},async create(input){return {id:`OCC-${input.requestId}`,ref:`OCC-${input.requestId}`,at:new Date().toISOString(),text:input.text,by:officers[0].name,type:input.type,siteId:input.siteId,authorId:officers[0].id};} },
  communications: { async markRead(){},async uploadFile(file,channelId,requestId){await latency(400);return addLocalChatFile(file,channelId,requestId,officers[0].name);},async fileUrl(reference){return localChatFileUrl(reference);},async issueClientLink(channelId,label,days){const id="CL-"+Math.random().toString(16).slice(2,14);mockLinks.push({id,channel:channelId,label,expires:new Date(Date.now()+days*864e5).toISOString(),revoked:false,createdBy:officers[0].name,createdAt:new Date().toISOString()});return {url:"/client#demo-"+id,expires:mockLinks.at(-1)!.expires};},async clientLinks(channelId){return mockLinks.filter((link)=>link.channel===channelId).map(({channel:_channel,...link})=>link);},async revokeClientLink(id){const link=mockLinks.find((item)=>item.id===id);if(link)link.revoked=true;},async people(){return officers.slice(1).map((officer)=>({id:officer.id,name:officer.name}));},async startGroup(input){return {id:`demo-group-${input.requestId}`,name:input.name,kind:"group",unread:0,participantIds:[officers[0].id,...input.participants].sort()};},async startDirect(userId){const person=officers.find((officer)=>officer.id===userId);return {id:`demo-dm-${userId}`,name:person?.name??"Direct message",kind:"direct",unread:0};} },
  handovers: { async accept() {} },
  push: { async subscribe(){}, async unsubscribe(){} },
  references: { async allocate(type){const key="opero.mock.seq."+type;const n=Number(globalThis.localStorage?.getItem(key)??"0")+1;try{globalThis.localStorage?.setItem(key,String(n));}catch{}return `${type}-DEMO-${new Date().getFullYear()}-${String(n).padStart(6,"0")}`;}, async link(){}, async links(){return [];} },
  statements: {
    async approvalStatus() { return {}; },
    async issueApproval(reference) { return { url: "/statement/approve#" + reference, expires: new Date(Date.now() + 7 * 864e5).toISOString() }; },
  },
  session: {
    async rotateRecoveryCodes() { return []; },
    async currentOfficer() { await latency(); return officers[0]; },
    async currentSite() { await latency(); return sites[0]; },
    async currentShift() { await latency(); return activeShift; },
    async sites() { await latency(); return sites; },
    async signIn() { await latency(); return { officer: officers[0], sites, organizationName: "Meridian Operations Group", incidents, evidence }; },
    async loadOperationalData() { await latency(); return { incidents, evidence }; },
    async currentWorkspace() { return { officer: officers[0], sites, organizationName: "Meridian Operations Group", incidents, evidence }; },
    async signUp() { await latency(); return { needsEmailConfirmation: false }; },
    async createOrganization() { await latency(); return "org-meridian"; },
    async createSite() { await latency(); return sites[0]; },
    async verifyMfa() { await latency(); },
    async signOut() { await latency(); },
    async resetPassword() { await latency(); },
    async updatePassword() { await latency(); },
  },
  emergency: {
    async raiseAlert() {
      await latency(1400);
      if (typeof navigator !== "undefined" && !navigator.onLine) throw new Error("offline");
      return {
        alertId: `EA-${Date.now().toString().slice(-6)}`,
        deliveredAt: new Date().toISOString(),
        acknowledgedBy: new Promise((r) => setTimeout(() => r("Control Room · J. Okafor"), 2600)),
      };
    },
  },
  incidents: {
    async recent() { await latency(); return incidents; },
    async create(incident) { await latency(300); incidents.unshift(incident); return incident; },
  },
  operational: {
    async loadAll() { await latency(); return {}; },
    async communications(){return {channels,messages};},
    async syncCollection() { await latency(100); },
  },
  evidence: {
    async redact(ref){const item=evidence.find((item)=>item.ref===ref);if(!item)throw new Error("Evidence not found.");return {...item,id:ref+"-W1",ref:ref+"-W1",copy:"working",derivedFrom:ref};},
    async previewUrl() { return ""; },
    async verifyIntegrity() { await latency(); },
    async recordAction() { await latency(); },
    async recent({ owner }) { await latency(500); return evidence.filter((e) => e.owner === owner || e.origin === "Public upload link"); },
    async get(ref) { await latency(400); return evidence.find((e) => e.ref.toLowerCase() === ref.trim().toLowerCase()) ?? null; },
    async tag(ref, { incident, categories }) { await latency(400); const e = evidence.find((x) => x.ref === ref)!; return { ...e, incident, categories }; },
    async share() { await latency(700); const d = new Date(); return { shareId: `SHR-${Date.now().toString().slice(-6)}`, expires: d.toISOString() }; },
    async approveShare() { await latency(250); return {}; },
    async revokeShare() { await latency(250); },
    async create({ file, title, kind, siteId, incident, categories }) {
      await latency(500);
      const at = new Date().toISOString();
      const ref = `EVD-${Date.now().toString().slice(-8)}`;
      const item: Evidence = { id: ref, ref, kind, title, copy: "original", incident: incident ?? "", size: `${(file.size / 1_000_000).toFixed(1)} MB`, disclosure: "not-disclosed", recordedOn: at, owner: officers[0].name, categories, custody: [{ at, who: officers[0].name, action: "Uploaded in the Opero app" }] };
      evidence.unshift(item);
      return item;
    },
  },
};
