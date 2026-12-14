"use client";
import * as React from "react";
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { SearchField } from "@/components/ui/search-field";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { services } from "@/services";
import { groupDraftErrors,GROUP_NAME_MAX,GROUP_PARTICIPANTS_MAX } from "@/domain/group-draft";
import { useVardren } from "../store";
import type { Channel } from "@/services/mock/data/ops";

/** Private group creation: a name plus 1–29 active colleagues. The creator is always added by the server. */
export function GroupDialog({open,onOpenChange,onCreated}:{open:boolean;onOpenChange:(open:boolean)=>void;onCreated:(channel:Channel)=>void}){
  const s=useVardren();
  const alive=React.useRef(true);
  React.useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
  const [people,setPeople]=React.useState<{id:string;name:string}[]>([]),[query,setQuery]=React.useState(""),[loading,setLoading]=React.useState(false),[loadError,setLoadError]=React.useState("");
  const [name,setName]=React.useState(""),[selected,setSelected]=React.useState<string[]>([]),[attempted,setAttempted]=React.useState(false),[busy,setBusy]=React.useState(false);
  // One request id per draft so a retried submission after a dropped response reopens the same group instead of creating a duplicate.
  const [requestId,setRequestId]=React.useState("");
  React.useEffect(()=>{
    if(!open)return;
    let active=true;
    queueMicrotask(()=>{if(!active)return;setLoading(true);setLoadError("");setName("");setSelected([]);setQuery("");setAttempted(false);setRequestId(crypto.randomUUID());});
    void services.communications.people().then((items)=>{if(active)setPeople(items);}).catch((cause)=>{if(active)setLoadError(cause instanceof Error?cause.message:"Could not load colleagues.");}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[open]);
  const names=React.useMemo(()=>new Map(people.map((person)=>[person.id,person.name])),[people]);
  const results=people.filter((person)=>person.name.toLowerCase().includes(query.trim().toLowerCase()));
  const errors=groupDraftErrors(name,selected);
  const full=selected.length>=GROUP_PARTICIPANTS_MAX;
  const toggle=(id:string,checked:boolean)=>setSelected((current)=>checked?(current.includes(id)||current.length>=GROUP_PARTICIPANTS_MAX?current:[...current,id]):current.filter((item)=>item!==id));
  const submit=async()=>{
    setAttempted(true);
    if(errors.name||errors.participants||busy||!requestId)return;
    setBusy(true);
    try{
      const channel=await services.communications.startGroup({requestId,name:name.trim(),participants:selected});
      if(!alive.current)return;
      s.addChannel(channel);onOpenChange(false);onCreated(channel);
      toast({tone:"success",title:"Group created",description:`${channel.name} is visible only to its ${selected.length+1} members.`});
    }catch(cause){toast({tone:"critical",title:"Could not create group",description:cause instanceof Error?cause.message:"Try again."});}
    finally{if(alive.current)setBusy(false);}
  };
  return <Dialog open={open} onOpenChange={(next)=>{if(!busy)onOpenChange(next);}}><DialogContent><DialogHeader><DialogTitle>New group</DialogTitle><DialogDescription>Name the group and choose who to add. Only the people in the group can read it, and members cannot be changed after it is created.</DialogDescription></DialogHeader>
    <form className="grid gap-4" onSubmit={(event)=>{event.preventDefault();void submit();}}>
      <Field label="Group name" htmlFor="group-name" required error={attempted?errors.name:undefined} hint={`Up to ${GROUP_NAME_MAX} characters, for example “Night shift supervisors”.`}>
        <Input id="group-name" value={name} maxLength={GROUP_NAME_MAX} autoComplete="off" onChange={(event)=>setName(event.target.value)} aria-invalid={attempted&&!!errors.name}/>
      </Field>
      <fieldset className="grid gap-2">
        <legend className="mb-1.5 flex w-full items-center justify-between text-sm font-medium"><span>Participants <span className="text-critical-text" aria-hidden>*</span></span><span className="font-mono text-xs text-fg-muted" aria-live="polite">{selected.length}/{GROUP_PARTICIPANTS_MAX} selected</span></legend>
        {selected.length?<ul className="flex flex-wrap gap-1.5" aria-label="Selected participants">{selected.map((id)=><li key={id}><button type="button" className="rounded-full border border-border bg-surface-sunken px-2.5 py-0.5 text-xs hover:border-border-strong" onClick={()=>toggle(id,false)} aria-label={`Remove ${names.get(id)??"participant"}`}>{names.get(id)??"Vardren user"} <span aria-hidden>×</span></button></li>)}</ul>:null}
        <SearchField value={query} onValueChange={setQuery} placeholder="Search colleagues" aria-label="Search colleagues"/>
        {loading?<p className="text-sm text-fg-muted">Loading colleagues…</p>:loadError?<p role="alert" className="text-sm text-critical-text">{loadError}</p>:results.length?<div className="grid max-h-60 gap-0.5 overflow-y-auto rounded-md border border-border p-1">{results.map((person)=>{const checked=selected.includes(person.id);return <label key={person.id} className="flex min-h-10 cursor-pointer items-center gap-3 rounded px-2 text-sm hover:bg-surface-hover has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"><Checkbox checked={checked} disabled={busy||(!checked&&full)} onCheckedChange={(value)=>toggle(person.id,value===true)}/>{person.name}</label>;})}</div>:<p className="text-sm text-fg-muted">{query?"No matching colleagues.":"No other active colleagues are available. An administrator can invite team members."}</p>}
        {attempted&&errors.participants?<p role="alert" className="text-xs text-critical-text">{errors.participants}</p>:full?<p className="text-xs text-fg-muted">You have reached the {GROUP_PARTICIPANTS_MAX}-colleague limit.</p>:<p className="text-xs text-fg-muted">You are added automatically.</p>}
      </fieldset>
      <DialogFooter><Button type="button" variant="secondary" disabled={busy} onClick={()=>onOpenChange(false)}>Cancel</Button><Button type="submit" loading={busy} disabled={loading||!!loadError}>Create group</Button></DialogFooter>
    </form>
  </DialogContent></Dialog>;
}
