import "server-only";
import { HttpError } from "./auth-session";
import { createEvidence, evidenceRow, custody } from "./evidence";
import type { Context } from "./context";
import { processMedia, MediaError } from "./media-process";

const active=new Set<string>();
export async function redactEvidence(ctx:Context,ref:string,input:unknown){
  const original=await evidenceRow(ctx,ref);
  if(original.copy_type!=="original"||!original.storage_path)throw new HttpError(400,"Choose an uploaded original.");
  if(active.has(ctx.user.id)||active.size>=2)throw new HttpError(429,"Another media job is running. Retry when it finishes.");
  active.add(ctx.user.id);
  try {
    const {data:file,error}=await ctx.db.storage.from("opero-evidence").download(original.storage_path);
    if(error||!file)throw new HttpError(404,"The original file could not be loaded.");
    const metadata=original.metadata as Record<string,string>;
    const result=await processMedia(file,metadata.content_type??"",original.kind,input);
    const saved=await createEvidence(ctx,{
      file:new File([new Uint8Array(result.bytes)],result.name,{type:result.type}),
      title:original.title+" (processed working copy)",kind:original.kind as "photo"|"receipt"|"audio"|"bwv"|"cctv",siteId:original.site_id,
      incident:metadata.incident_ref||undefined,categories:original.categories,derivedFrom:original.reference,processing:result.processing,
    });
    await custody(ctx,original,"Working copy "+saved.ref+" created: "+result.processing.join(", "));
    return saved;
  }catch(error){if(error instanceof MediaError)throw new HttpError(error.status,error.message);throw error;}
  finally{active.delete(ctx.user.id);}
}
