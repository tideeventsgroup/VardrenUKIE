import {z} from "zod";
import {createHash,randomUUID} from "node:crypto";
import {context,can,canReadRecord} from "@/server/context";
import {HttpError,verifySameOrigin,requireLocalUser} from "@/server/auth-session";
import {readLimitedBody} from "@/server/http";
import {documentSchema} from "@/domain/document";
import {documentFileTypes,validDocumentFile} from "@/domain/document-file";

export async function POST(request:Request){
  try{
    verifySameOrigin(request);await requireLocalUser(request.headers);
    const bytes=await readLimitedBody(request,11*1024*1024);
    const form=await new Request(request.url,{method:"POST",headers:{"Content-Type":request.headers.get("content-type")??""},body:bytes}).formData();
    const metadata=z.object({organizationId:z.uuid().optional(),siteId:z.uuid(),title:z.string().trim().min(2).max(200),sourceRef:z.string().min(1).max(160).optional()}).parse(JSON.parse(String(form.get("metadata")??"{}")));
    const file=form.get("file");if(!(file instanceof File))throw new HttpError(400,"Choose a document file.");
    const ctx=await context(request.headers,metadata.organizationId);
    if(!can(ctx,"ops.supervise")&&!can(ctx,"command")&&!can(ctx,"admin"))throw new HttpError(403,"Document management permission is required.");
    if(ctx.settings.disabledApps.includes("documents")||!ctx.sites.some((site)=>site.id===metadata.siteId))throw new HttpError(403,"Documents are unavailable for this site.");
    if(metadata.sourceRef){
      const {data:source,error}=await ctx.db.from("operational_records").select("payload,created_by").eq("organization_id",ctx.organization.id).eq("record_type","documents").eq("reference",metadata.sourceRef).maybeSingle();
      if(error||!source||!canReadRecord(ctx,"documents",source.payload as Record<string,unknown>,source.created_by))throw new HttpError(404,"Source document not found.");
      const sourceDocument=documentSchema.safeParse(source.payload);
      if(!sourceDocument.success||sourceDocument.data.attachment?.type!=="application/pdf"||file.type!=="application/pdf")throw new HttpError(400,"The referenced source and copy must both be PDFs.");
    }
    const type=z.enum(documentFileTypes).parse(file.type);
    const content=new Uint8Array(await file.arrayBuffer());
    if(!validDocumentFile(content,type))throw new HttpError(400,"Choose a valid PDF, UTF-8 text file, PNG or JPEG under 10 MB.");
    const id="DOC-"+randomUUID().slice(0,12).toUpperCase(),path=ctx.organization.id+"/documents/"+randomUUID();
    const safeName=file.name.replace(/[^\w. -]/g,"_").slice(0,160)||"document";
    const {error:uploadError}=await ctx.db.storage.from("opero-evidence").upload(path,content,{contentType:type,upsert:false});
    if(uploadError)throw new Error("Upload failed");
    const payload={id,ref:id,title:metadata.title,kind:"Uploaded file",content:"",status:"draft",siteId:metadata.siteId,templateId:"uploaded-file",...(metadata.sourceRef?{sourceRef:metadata.sourceRef}:{}),updatedAt:new Date().toISOString(),updatedBy:ctx.officer.name,attachment:{path,name:safeName,type,size:content.length,sha256:createHash("sha256").update(content).digest("hex")}};
    const {error}=await ctx.db.rpc("create_uploaded_document",{p_organization_id:ctx.organization.id,p_site_id:metadata.siteId,p_actor_id:ctx.user.id,p_reference:id,p_payload:payload});
    if(error){await ctx.db.storage.from("opero-evidence").remove([path]);throw new Error("Document record failed");}
    return Response.json({result:{ref:id}},{headers:{"Cache-Control":"no-store"}});
  }catch(error){const status=error instanceof HttpError?error.status:error instanceof z.ZodError||error instanceof SyntaxError?400:500;return Response.json({error:error instanceof HttpError?error.message:status===400?"Invalid document details or file type.":"The document could not be uploaded."},{status,headers:{"Cache-Control":"no-store"}});}
}
