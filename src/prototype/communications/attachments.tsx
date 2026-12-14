"use client";
import * as React from "react";
import {Download,Paperclip} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Field} from "@/components/ui/field";
import {toast} from "@/components/ui/toast";
import {services,dataSource} from "@/services";
import {useVardren} from "../store";
import type {Message} from "@/services/mock/data/ops";

export function AttachmentButton({channelId,disabled=false}:{channelId:string;disabled?:boolean}){
  const s=useVardren();
  const [open,setOpen]=React.useState(false),[file,setFile]=React.useState<File | null>(null),[busy,setBusy]=React.useState(false);
  const requestId=React.useRef<string | null>(null);
  return <><Button size="icon" variant="ghost" aria-label="Attach a file" disabled={disabled||dataSource!=="api"} onClick={()=>setOpen(true)}><Paperclip/></Button>
    <Dialog open={open} onOpenChange={(value)=>{if(!busy)setOpen(value);}}><DialogContent><DialogHeader><DialogTitle>Send a file</DialogTitle><DialogDescription>PDF, text, PNG or JPEG up to 10 MB. Only people who can read this channel can download it.</DialogDescription></DialogHeader>
      <Field label="File" required><Input type="file" accept=".pdf,.txt,.png,.jpg,.jpeg,application/pdf,text/plain,image/png,image/jpeg" onChange={(event)=>{setFile(event.target.files?.[0]??null);requestId.current=null;}}/></Field>
      <DialogFooter><Button variant="secondary" disabled={busy} onClick={()=>setOpen(false)}>Cancel</Button><Button loading={busy} disabled={!file||!s.online} onClick={async()=>{
        if(!file||!s.backendIdentity)return;
        const expected=s.beginMessageRefresh();if(!expected){toast({tone:"warning",title:"Messages are still syncing",description:"Wait for pending messages to finish before sending a file."});return;}
        const id=requestId.current??crypto.randomUUID();requestId.current=id;setBusy(true);
        try{const message=await services.communications.uploadFile(file,channelId,id,s.backendIdentity);const visible=s.finishMessageRefresh(expected,[...expected.filter((item)=>item.id!==message.id),message]);setOpen(false);setFile(null);requestId.current=null;toast({tone:"success",title:"File sent",description:visible?undefined:"It will appear when the conversation refreshes."});}
        catch(error){toast({tone:"critical",title:"File not confirmed",description:error instanceof Error?error.message:"Retry with the same file."});}finally{setBusy(false);}
      }}>Send file</Button></DialogFooter>
      {!s.online&&<p className="text-xs text-warning-text">Connect to send files.</p>}
    </DialogContent></Dialog>
  </>;
}

export function MessageAttachment({message}:{message:Message}){
  const [busy,setBusy]=React.useState(false);
  if(!message.file)return null;
  return <Button variant="secondary" size="sm" loading={busy} onClick={async()=>{setBusy(true);try{const result=await services.communications.fileUrl(message.id);const link=document.createElement("a");link.href=result.url;link.rel="noreferrer";link.click();}catch(error){toast({tone:"critical",title:"Attachment unavailable",description:error instanceof Error?error.message:"Try again."});}finally{setBusy(false);}}}><Download/>{message.file.name}</Button>;
}
