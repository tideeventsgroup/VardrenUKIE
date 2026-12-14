"use client";
import * as React from "react";
import { Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { SearchField } from "@/components/ui/search-field";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { services } from "@/services";
import { useVardren } from "../store";
import type { Channel } from "@/services/mock/data/ops";

export function DirectDialog({open,onOpenChange,onCreated}:{open:boolean;onOpenChange:(open:boolean)=>void;onCreated:(channel:Channel)=>void}){
  const s=useVardren();
  const alive=React.useRef(true);
  React.useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
  const [people,setPeople]=React.useState<{id:string;name:string}[]>([]),[query,setQuery]=React.useState(""),[loading,setLoading]=React.useState(false),[error,setError]=React.useState(""),[busy,setBusy]=React.useState<string | null>(null);
  React.useEffect(()=>{
    if(!open)return;
    let active=true;queueMicrotask(()=>{if(active){setLoading(true);setError("");}});
    void services.communications.people().then((items)=>{if(active)setPeople(items);}).catch((cause)=>{if(active)setError(cause instanceof Error?cause.message:"Could not load colleagues.");}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[open]);
  const results=people.filter((person)=>person.name.toLowerCase().includes(query.trim().toLowerCase()));
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>New direct message</DialogTitle><DialogDescription>Choose a colleague. Only the two participants can read this conversation.</DialogDescription></DialogHeader>
    <SearchField value={query} onValueChange={setQuery} placeholder="Search colleagues" aria-label="Search colleagues"/>
    {loading?<p className="text-sm text-fg-muted">Loading colleagues…</p>:error?<p role="alert" className="text-sm text-critical-text">{error}</p>:results.length?<div className="grid max-h-72 gap-1 overflow-y-auto">{results.map((person)=><Button key={person.id} variant="ghost" className="justify-start" disabled={!!busy} onClick={async()=>{setBusy(person.id);try{const channel=await services.communications.startDirect(person.id);if(!alive.current)return;s.addChannel(channel);onOpenChange(false);onCreated(channel);}catch(cause){toast({tone:"critical",title:"Could not open conversation",description:cause instanceof Error?cause.message:"Try again."});}finally{setBusy(null);}}}>{person.name}</Button>)}</div>:<p className="text-sm text-fg-muted">{query?"No matching colleagues.":"No other active colleagues are available. An administrator can invite team members."}</p>}
  </DialogContent></Dialog>;
}
