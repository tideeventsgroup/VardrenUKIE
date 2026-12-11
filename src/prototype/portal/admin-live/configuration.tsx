"use client";
import * as React from "react";
import { Plus } from "lucide-react";
import { catalogue,groupNames,type AppGroup } from "@/config/catalogue";
import { environments,type TermKey } from "@/config/environments";
import { roles } from "@/config/roles";
import { templates } from "@/config/forms/templates";
import { capabilityIds,customFormSchema,formFieldTypes } from "@/domain/admin";
import { Button } from "@/components/ui/button";
import { Input,Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Switch } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogFooter } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { Card,useAdministration,useAdminResource } from "./provider";

export function OrganizationSettings(){
  const {snapshot,update,setName}=useAdministration(),settings=snapshot.settings;
  return <>
    <Card title="Organisation"><Field label="Organisation name" required><Input value={snapshot.organization.name} onChange={(event)=>setName(event.target.value)}/></Field>
      <Field label="Organisation code"><Input readOnly value={snapshot.organization.slug}/></Field>
      <Field label="Default operational environment"><select className="h-10 rounded-md border border-border bg-surface px-2" value={settings.environment} onChange={(event)=>update((value)=>({...value,environment:event.target.value}))}>{environments.map((env)=><option key={env.id} value={env.id}>{env.name}</option>)}</select></Field>
      <label className="flex items-center justify-between gap-3 text-sm">Show specialist clinical and event apps<Switch checked={settings.showSpecialistApps} onCheckedChange={(showSpecialistApps)=>update((value)=>({...value,showSpecialistApps}))}/></label><p className="text-xs text-fg-muted">These apps are hidden from the launcher by default. This setting does not delete records or change access permissions.</p>
      <Button variant="secondary" onClick={()=>{const env=environments.find((item)=>item.id===settings.environment)!;update((value)=>({...value,disabledApps:catalogue.filter((app)=>!env.defaultGroups.includes(app.group)).map((app)=>app.id)}));}}>Apply environment’s default modules</Button>
    </Card>
    {(Object.keys(groupNames) as AppGroup[]).map((group)=><Card key={group} title={groupNames[group]}><div className="grid gap-x-6 sm:grid-cols-2 xl:grid-cols-3">{catalogue.filter((app)=>app.group===group).map((app)=><label key={app.id} className="flex items-center gap-3 border-b border-border py-2 text-sm"><app.Icon className="size-4"/><span className="flex-1">{app.name}</span><Switch checked={!settings.disabledApps.includes(app.id)} onCheckedChange={(enabled)=>update((value)=>({...value,disabledApps:enabled?value.disabledApps.filter((id)=>id!==app.id):[...new Set([...value.disabledApps,app.id])]}))}/></label>)}</div></Card>)}
  </>;
}
export function TerminologySettings(){
  const {snapshot,update}=useAdministration(),settings=snapshot.settings;
  const keys:TermKey[]=["site","sites","officer","officers","shift","incident","incidents","zone","subject","customer","control","patrol"];
  return <Card title="Terminology" sub="Overrides apply across the workspace after saving and syncing. Clear a field to use the environment’s default.">
    {keys.map((key)=><Field key={key} label={key}><Input value={settings.terminology[key]??""} onChange={(event)=>update((value)=>{const terminology={...value.terminology};if(event.target.value)terminology[key]=event.target.value;else delete terminology[key];return{...value,terminology};})}/></Field>)}
  </Card>;
}
export function PermissionsSettings(){
  const {snapshot,update}=useAdministration(),settings=snapshot.settings;
  return <Card title="Roles and permissions" sub="Medical permissions also require verified qualifications on the member’s record.">
    <div className="overflow-x-auto"><table className="text-sm"><thead><tr><th className="sticky left-0 bg-surface py-2 pr-4 text-left">Capability</th>{roles.map((role)=><th key={role.id} className="h-40 min-w-10 pb-2 align-bottom text-xs font-medium"><span className="inline-block whitespace-nowrap" style={{writingMode:"vertical-rl",transform:"rotate(180deg)"}}>{role.name}</span></th>)}</tr></thead>
      <tbody>{capabilityIds.map((capability)=><tr key={capability} className="border-t border-border"><td className="sticky left-0 whitespace-nowrap bg-surface py-2 pr-4 font-mono text-xs">{capability}</td>{roles.map((role)=><td key={role.id} className="text-center"><input type="checkbox" aria-label={role.name+": "+capability} checked={(settings.roleCapabilities[role.id]??role.caps).includes(capability)} disabled={role.id==="org-admin"&&["admin","ops.core"].includes(capability)} onChange={(event)=>update((value)=>{const current=value.roleCapabilities[role.id]??role.caps;return{...value,roleCapabilities:{...value.roleCapabilities,[role.id]:event.target.checked?[...current,capability]:current.filter((item)=>item!==capability)}};})}/></td>)}</tr>)}</tbody>
    </table></div>
  </Card>;
}
export function CategoriesSettings(){
  const {snapshot,update}=useAdministration(),settings=snapshot.settings;
  const [name,setName]=React.useState("");
  return <>
    <Card title="Add incident category"><div className="flex gap-2"><Input value={name} onChange={(event)=>setName(event.target.value)} placeholder="Category name"/><Button disabled={name.trim().length<2||!!settings.categories[name.trim()]} onClick={()=>{update((value)=>({...value,categories:{...value.categories,[name.trim()]:["General"]}}));setName("");}}><Plus/>Add</Button></div></Card>
    {Object.entries(settings.categories).map(([category,types])=><Card key={category} title={category}>
      <Field label="Incident types" required hint="One type per line"><Textarea rows={3} value={types.join("\n")} onChange={(event)=>update((value)=>({...value,categories:{...value.categories,[category]:event.target.value.split("\n")}}))}/></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.restrictedCategories.includes(category)} onChange={(event)=>update((value)=>({...value,restrictedCategories:event.target.checked?[...value.restrictedCategories,category]:value.restrictedCategories.filter((item)=>item!==category)}))}/>Restrict incidents to their reporting officer and supervisors</label>
    </Card>)}
  </>;
}
export function NotificationsSettings(){
  const {snapshot,update}=useAdministration(),settings=snapshot.settings;
  const labels:Record<string,string>={"incident.critical":"Critical incident","emergency":"Emergency assistance","evidence.requested":"Evidence share requested","form.submitted":"Form submitted","intel.pending":"Intelligence awaiting approval","clinical.review":"Clinical review requested"};
  return <Card title="Notification rules" sub="These rules control in-app notifications. No email or SMS delivery is configured.">
    {settings.notifications.map((rule,index)=><div key={rule.event} className="grid gap-2 border-b border-border py-3 sm:grid-cols-[1fr_160px_auto]"><span className="text-sm">{labels[rule.event]}</span><select className="h-9 rounded-md border border-border bg-surface px-2 text-sm" value={rule.audience} onChange={(event)=>update((value)=>({...value,notifications:value.notifications.map((item,i)=>i===index?{...item,audience:event.target.value as typeof item.audience}:item)}))}>{["all","supervisors","controllers","clinical"].map((audience)=><option key={audience}>{audience}</option>)}</select><Switch checked={rule.enabled} onCheckedChange={(enabled)=>update((value)=>({...value,notifications:value.notifications.map((item,i)=>i===index?{...item,enabled}:item)}))}/></div>)}
  </Card>;
}
export function ApprovalsSettings(){
  const {snapshot,update}=useAdministration(),settings=snapshot.settings;
  return <>
    {(["incident","intelligence","exclusion","clinical","evidence"] as const).map((workflow)=><Card key={workflow} title={workflow.charAt(0).toUpperCase()+workflow.slice(1)+" approvals"}>
      <div className="grid gap-2 sm:grid-cols-2">{roles.map((role)=><label key={role.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.approvals[workflow].includes(role.id)} onChange={(event)=>update((value)=>({...value,approvals:{...value.approvals,[workflow]:event.target.checked?[...value.approvals[workflow],role.id]:value.approvals[workflow].filter((id)=>id!==role.id)}}))}/>{role.name}</label>)}</div>
      {workflow==="clinical"&&<p className="text-xs text-fg-muted">Clinical review capability and verified clinical qualifications are always required.</p>}
    </Card>)}
    <Card title="Link expiry"><Field label="Witness approval expiry (days)" required hint="1–7 days"><Input type="number" min={1} max={7} value={settings.approvals.witnessExpiryDays} onChange={(event)=>update((value)=>({...value,approvals:{...value.approvals,witnessExpiryDays:Number(event.target.value)}}))}/></Field><Field label="Maximum evidence share expiry (days)" required hint="1–30 days"><Input type="number" min={1} max={30} value={settings.approvals.evidenceMaxDays} onChange={(event)=>update((value)=>({...value,approvals:{...value.approvals,evidenceMaxDays:Number(event.target.value)}}))}/></Field></Card>
  </>;
}
export function RetentionSettings(){
  const {snapshot,update}=useAdministration(),settings=snapshot.settings;
  const [reference,setReference]=React.useState(""),[reason,setReason]=React.useState("");
  const due=useAdminResource<{reference:string;type:string;dueAt:string;held:boolean}>("admin.retentionDue");
  const scheduled=useAdminResource<{reviewed_at:string}>("admin.retentionStatus");
  const labels:Record<keyof typeof settings.retention,string>={notebookDays:"Notebook entries",incidentDays:"Incident reports",personReviewDays:"Person record review",untaggedEvidenceDays:"Untagged evidence",taggedEvidenceDays:"Tagged evidence",communicationsDays:"Communications",clinicalAdultDays:"Adult clinical records",clinicalChildDays:"Child clinical records"};
  return <>
    <Card title="Retention policy" sub="Periods are saved as review/retention policy; this does not automatically destroy records. Legal holds block deletion. Clinical periods must be set by your clinical governance lead.">
      <div className="grid gap-3 sm:grid-cols-2">{(Object.keys(labels) as (keyof typeof labels)[]).map((key)=><Field key={key} label={labels[key]+" (days)"}><Input type="number" min={1} max={36500} placeholder="Not set" value={settings.retention[key]??""} onChange={(event)=>update((value)=>({...value,retention:{...value.retention,[key]:event.target.value?Number(event.target.value):null}}))}/></Field>)}</div>
    </Card>
    <Card title="Scheduled retention review" sub="Runs daily at 02:00 UTC using saved policy. No records are deleted. Clinical and person reviews are not included.">
      {scheduled.error?<p role="alert" className="text-sm text-critical-text">{scheduled.error}</p>:<p className="text-sm text-fg-secondary">{scheduled.items[0]?`Last completed: ${new Date(scheduled.items[0].reviewed_at).toLocaleString("en-GB")}`:scheduled.loading?"Loading review status…":"No completed review yet."}</p>}
      <Button size="sm" variant="secondary" onClick={scheduled.reload}>Refresh status</Button>
    </Card>
    <Card title="Records due for review" sub="Calculated from saved policy on refresh. Up to 100 incidents, notebook entries and messages, and 500 evidence records are checked per refresh; clinical and person reviews are not included.">
      <Button size="sm" variant="secondary" onClick={due.reload}>Refresh review list</Button>
      {due.error && <p role="alert" className="text-sm text-critical-text">{due.error}</p>}
      {due.loading ? <p className="text-sm text-fg-muted">Loading records…</p> : due.items.length ? <div className="max-h-80 overflow-y-auto">{due.items.map((item)=><div key={item.type+item.reference} className="flex flex-wrap gap-2 border-b border-border py-2 text-sm"><span className="flex-1">{item.type} · {item.reference}</span><span>Due {item.dueAt.slice(0,10)}</span>{item.held&&<Badge tone="warning">Legal hold</Badge>}</div>)}</div> : <p className="text-sm text-fg-muted">No records due for review in the checked set.</p>}
    </Card>
    <Card title="Legal holds"><Field label="Record reference" required><Input value={reference} onChange={(event)=>setReference(event.target.value)}/></Field><Field label="Reason" required hint="At least 10 characters"><Textarea value={reason} onChange={(event)=>setReason(event.target.value)}/></Field>
      <Button variant="secondary" disabled={reference.trim().length<2||reason.trim().length<10} onClick={()=>{update((value)=>({...value,legalHolds:[...value.legalHolds,{id:crypto.randomUUID(),reference:reference.trim(),reason:reason.trim(),createdAt:new Date().toISOString(),createdBy:"00000000-0000-4000-8000-000000000000"}]}));setReference("");setReason("");}}>Add hold</Button>
      {settings.legalHolds.map((hold)=><div key={hold.id} className="flex items-start gap-3 rounded-md border border-border p-3 text-sm"><span className="flex-1"><b>{hold.reference}</b><br/>{hold.reason}</span><Button size="sm" variant="ghost" onClick={()=>update((value)=>({...value,legalHolds:value.legalHolds.filter((item)=>item.id!==hold.id)}))}>Release</Button></div>)}
    </Card>
  </>;
}

export function FormsSettings(){
  const {snapshot,update}=useAdministration(),settings=snapshot.settings;
  const [creating,setCreating]=React.useState(false),[name,setName]=React.useState(""),[id,setId]=React.useState("");
  const [fields,setFields]=React.useState<{id:string;label:string;type:typeof formFieldTypes[number];required:boolean;options?:string[]}[]>([]);
  const [approval,setApproval]=React.useState<"none"|"supervisor"|"clinical">("supervisor");
  const [editing,setEditing]=React.useState<string>();
  const customIds=new Set(settings.customForms.map((form)=>form.id));
  const library=[...templates.filter((template)=>!customIds.has(template.id)),...settings.customForms];
  const open=(form?:typeof settings.customForms[number])=>{setCreating(true);setEditing(form?.id);setId(form?.id??"");setName(form?.name??"");setApproval(form?.approval??"supervisor");setFields(form?.sections.flatMap((section)=>section.fields.map((field)=>({...field,required:!!field.required})))??[]);};
  return <>
    <div className="flex justify-end"><Button onClick={()=>open()}><Plus/>Create form</Button></div>
    {library.map((template)=>{const value=settings.forms[template.id]??{enabled:true,approval:template.approval??"none"};return <Card key={template.id} title={template.name} sub={template.id+" · "+template.category}>
      <div className="flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 text-sm"><Switch checked={value.enabled} onCheckedChange={(enabled)=>update((settings)=>({...settings,forms:{...settings.forms,[template.id]:{...value,enabled}}}))}/>Enabled</label>
        <select aria-label={"Approval for "+template.name} className="ml-auto h-9 rounded-md border border-border bg-surface px-2 text-sm" value={value.approval} onChange={(event)=>update((settings)=>({...settings,forms:{...settings.forms,[template.id]:{...value,approval:event.target.value as typeof value.approval}}}))}>{["none","supervisor","clinical"].map((item)=><option key={item}>{item}</option>)}</select>
        {customIds.has(template.id)&&<Button size="sm" variant="secondary" onClick={()=>open(settings.customForms.find((form)=>form.id===template.id))}>Edit fields</Button>}
      </div>
    </Card>;})}
    <Dialog open={creating} onOpenChange={setCreating}><DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>{editing?"Edit form":"Create form"}</DialogTitle></DialogHeader>
      <Field label="Name" required><Input value={name} onChange={(event)=>setName(event.target.value)}/></Field><Field label="Form ID" required hint="Lowercase letters, numbers and hyphens"><Input readOnly={!!editing} value={id} onChange={(event)=>setId(event.target.value.toLowerCase())}/></Field>
      <Field label="Approval"><select className="h-10 rounded-md border border-border bg-surface px-2" value={approval} onChange={(event)=>setApproval(event.target.value as typeof approval)}>{["none","supervisor","clinical"].map((value)=><option key={value}>{value}</option>)}</select></Field>
      {fields.map((field,index)=><div key={field.id} className="grid gap-2 rounded-md border border-border p-3"><Input aria-label={"Field "+(index+1)+" label"} value={field.label} onChange={(event)=>setFields((items)=>items.map((item,i)=>i===index?{...item,label:event.target.value}:item))}/><div className="flex items-center gap-3"><select className="h-9 rounded-md border border-border bg-surface px-2 text-sm" value={field.type} onChange={(event)=>setFields((items)=>items.map((item,i)=>i===index?{...item,type:event.target.value as typeof item.type}:item))}>{formFieldTypes.filter((type)=>!["repeat","calculated"].includes(type)).map((type)=><option key={type}>{type}</option>)}</select><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={field.required} onChange={(event)=>setFields((items)=>items.map((item,i)=>i===index?{...item,required:event.target.checked}:item))}/>Required</label><Button size="sm" variant="ghost" onClick={()=>setFields((items)=>items.filter((_,i)=>i!==index))}>Remove</Button></div>{["select","multiselect","radio","checklist"].includes(field.type)&&<Textarea aria-label="Options" placeholder="One option per line" value={field.options?.join("\n")??""} onChange={(event)=>setFields((items)=>items.map((item,i)=>i===index?{...item,options:event.target.value.split("\n")}:item))}/>}</div>)}
      <Button variant="secondary" onClick={()=>setFields((items)=>[...items,{id:"field_"+crypto.randomUUID().slice(0,8),label:"New field",type:"text",required:false}])}>Add field</Button>
      <DialogFooter><Button variant="secondary" onClick={()=>setCreating(false)}>Cancel</Button><Button disabled={!fields.length} onClick={()=>{
        const result=customFormSchema.safeParse({id,name,approval,category:"Custom",version:"1.0",sections:[{id:"main",title:name,fields}]});
        if(!result.success){toast({tone:"warning",title:"Check the form",description:result.error.issues[0]?.message});return;}
        if(!editing&&library.some((template)=>template.id===id)){toast({tone:"warning",title:"This form ID is already in use"});return;}
        update((settings)=>({...settings,customForms:[...settings.customForms.filter((form)=>form.id!==id),result.data]}));setCreating(false);
      }}>Apply form draft</Button></DialogFooter>
    </DialogContent></Dialog>
  </>;
}
