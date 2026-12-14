"use client";
import * as React from "react";
import { EyeOff } from "lucide-react";
import { services } from "@/services";
import type { Evidence } from "@/services/mock/data/ops";
import { useVardren } from "../store";
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Switch } from "@/components/ui/checkbox";
import { toast } from "@/components/ui/toast";

type Region={x:number;y:number;width:number;height:number};
export function RedactionDialog({e,open,onOpenChange}:{e:Evidence;open:boolean;onOpenChange:(value:boolean)=>void}){
  const s=useVardren();
  const audio=e.kind==="audio";
  const photo=e.kind==="photo"||e.kind==="receipt";
  const options=audio?["Mute audio","Trim to the relevant part"]:photo?["Blur faces (automatic)","Blur number plates (automatic)","Blur an area by hand"]:["Blur faces (automatic)","Blur number plates (automatic)","Blur screens and documents","Mute audio","Trim to the relevant part"];
  const [selected,setSelected]=React.useState<string[]>([audio?"Mute audio":"Blur faces (automatic)"]);
  const [regions,setRegions]=React.useState<Region[]>([]);
  const [drag,setDrag]=React.useState<{x:number;y:number;endX:number;endY:number}>();
  const [source,setSource]=React.useState<string>();
  const [start,setStart]=React.useState("0");
  const [end,setEnd]=React.useState("");
  const [busy,setBusy]=React.useState(false);
  const manual=selected.includes("Blur an area by hand")||selected.includes("Blur screens and documents");
  React.useEffect(()=>{
    if(!open||audio)return;
    let active=true;
    void services.evidence.previewUrl(e.ref).then((url)=>{if(active)setSource(url);}).catch((error)=>toast({tone:"critical",title:"Preview could not load",description:error instanceof Error?error.message:"Try again."}));
    return()=>{active=false;};
  },[open,audio,e.ref]);
  const point=(event:React.PointerEvent<HTMLDivElement>)=>{
    const box=event.currentTarget.getBoundingClientRect();
    return{x:Math.max(0,Math.min(1,(event.clientX-box.left)/box.width)),y:Math.max(0,Math.min(1,(event.clientY-box.top)/box.height))};
  };
  const create=async()=>{
    setBusy(true);
    try{
      const result=await services.evidence.redact(e.ref,{
        faces:selected.includes("Blur faces (automatic)"),plates:selected.includes("Blur number plates (automatic)"),
        mute:selected.includes("Mute audio"),regions:manual?regions:[],
        start:selected.includes("Trim to the relevant part")?Number(start):0,
        end:selected.includes("Trim to the relevant part")&&end?Number(end):undefined,
      });
      s.setEvidence((items)=>[result,...items]);
      toast({tone:"success",title:"Working copy created",description:result.ref+" is hashed and stored separately. Review it before disclosure."});
      onOpenChange(false);s.nav.push("evidence-item",{id:result.id});
    }catch(error){toast({tone:"critical",title:"Working copy not created",description:error instanceof Error?error.message:"Try again."});}
    finally{setBusy(false);}
  };
  const rectangles=[...regions,...(drag?[{x:Math.min(drag.x,drag.endX),y:Math.min(drag.y,drag.endY),width:Math.abs(drag.endX-drag.x),height:Math.abs(drag.endY-drag.y)}]:[])];
  return <Dialog open={open} onOpenChange={(value)=>{if(!busy)onOpenChange(value);}}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <DialogHeader><DialogTitle>Create a redacted copy</DialogTitle><DialogDescription>The original {e.ref} stays intact. Selected operations create a separate, hashed working copy.</DialogDescription></DialogHeader>
      <div className="grid gap-1.5">{options.map((option)=><label key={option} className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm">{option}<Switch checked={selected.includes(option)} onCheckedChange={(value)=>setSelected((items)=>value?[...items,option]:items.filter((item)=>item!==option))}/></label>)}</div>
      {!audio&&source&&<div className={manual?"relative touch-none overflow-hidden rounded-md border border-primary":"relative overflow-hidden rounded-md border border-border"}
        onPointerDown={(event)=>{if(!manual)return;event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);const p=point(event);setDrag({...p,endX:p.x,endY:p.y});}}
        onPointerMove={(event)=>{if(!manual||!drag)return;const p=point(event);setDrag({...drag,endX:p.x,endY:p.y});}}
        onPointerUp={(event)=>{if(!drag)return;const p=point(event);const box={x:Math.min(drag.x,p.x),y:Math.min(drag.y,p.y),width:Math.abs(drag.x-p.x),height:Math.abs(drag.y-p.y)};if(box.width>.01&&box.height>.01)setRegions((items)=>[...items,box].slice(0,20));setDrag(undefined);}}
        onPointerCancel={()=>setDrag(undefined)}>
        {photo?<img src={source} alt="Original for selecting redaction regions" className="block h-auto w-full"/>:<video src={source} controls={!manual} muted className="block h-auto w-full"/>}
        {manual&&rectangles.map((region,index)=><span key={index} className="pointer-events-none absolute border-2 border-primary bg-primary/40" style={{left:region.x*100+"%",top:region.y*100+"%",width:region.width*100+"%",height:region.height*100+"%"}}/>)}
      </div>}
      {manual&&<div className="grid gap-2"><p className="text-xs text-fg-secondary">Drag across the preview to mask an area. Video masks apply to the same area throughout the clip.</p><div className="flex gap-2"><Button size="sm" variant="secondary" onClick={()=>setRegions([{x:0,y:0,width:1,height:1}])}>Mask entire frame</Button><Button size="sm" variant="ghost" onClick={()=>setRegions([])}>Clear areas</Button></div></div>}
      {selected.includes("Trim to the relevant part")&&<div className="grid grid-cols-2 gap-2"><Field label="Start (seconds)"><Input type="number" min={0} value={start} onChange={(event)=>setStart(event.target.value)}/></Field><Field label="End (seconds)" hint="Up to three minutes per copy"><Input type="number" min={0} value={end} onChange={(event)=>setEnd(event.target.value)}/></Field></div>}
      <p className="text-xs text-fg-muted">Automatic detection can miss faces or plates. Review the complete working copy and add manual masks where needed before sharing.</p>
      <DialogFooter><Button variant="secondary" disabled={busy} onClick={()=>onOpenChange(false)}>Cancel</Button><Button loading={busy} disabled={!selected.length||(manual&&!regions.length)} onClick={create}><EyeOff/>Create redacted copy</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
