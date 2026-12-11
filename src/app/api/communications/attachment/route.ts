import {z} from "zod";
import {createHash,randomUUID} from "node:crypto";
import {context,can,canReadRecord} from "@/server/context";
import {HttpError,requireLocalUser,verifySameOrigin} from "@/server/auth-session";
import {readLimitedBody} from "@/server/http";
import {documentFileTypes,validDocumentFile} from "@/domain/document-file";

export async function POST(request:Request){
  try{
    verifySameOrigin(request);await requireLocalUser(request.headers);
    const bytes=await readLimitedBody(request,11*1024*1024);
    const form=await new Request(request.url,{method:"POST",headers:{"Content-Type":request.headers.get("content-type")??""},body:bytes}).formData();
    const metadata=z.object({organizationId:z.uuid().optional(),expectedUserId:z.uuid(),channelId:z.string().min(1).max(160),requestId:z.uuid()}).parse(JSON.parse(String(form.get("metadata")??"{}")));
    const file=form.get("file");if(!(file instanceof File))throw new HttpError(400,"Choose a file.");
    const ctx=await context(request.headers,metadata.organizationId);
    if(ctx.user.id!==metadata.expectedUserId)throw new HttpError(403,"This upload belongs to another account.");
    const {data:channel,error:lookupError}=await ctx.db.from("operational_records").select("payload,created_by").eq("organization_id",ctx.organization.id).eq("record_type","channels").eq("reference",metadata.channelId).maybeSingle();
    if(lookupError||!channel||!canReadRecord(ctx,"channels",channel.payload as Record<string,unknown>,channel.created_by))throw new HttpError(403,"This channel is unavailable.");
    const channelPayload=channel.payload as Record<string,unknown>,canModerate=can(ctx,"ops.supervise")||can(ctx,"command");
    if(channelPayload.kind==="announcement"&&!canModerate)throw new HttpError(403,"Only supervisors and control can post announcements.");
    const type=z.enum(documentFileTypes).parse(file.type),content=new Uint8Array(await file.arrayBuffer());
    if(!validDocumentFile(content,type))throw new HttpError(400,"Choose a valid PDF, UTF-8 text file, PNG or JPEG up to 10 MB.");
    const path=ctx.organization.id+"/messages/"+randomUUID(),name=file.name.replace(/[^\w. -]/g,"_").slice(0,160)||"attachment",hash=createHash("sha256").update(content).digest("hex"),ref="MSG-"+metadata.requestId;
    const {error:uploadError}=await ctx.db.storage.from("opero-evidence").upload(path,content,{contentType:type,upsert:false});if(uploadError)throw new Error("Attachment upload failed");
    const payload={id:ref,channel:metadata.channelId,from:ctx.officer.name,at:new Date().toISOString(),text:"Shared a file",file:{path,name,type,size:content.length,sha256:hash}};
    const {data,error}=await ctx.db.rpc("create_message_attachment",{p_organization_id:ctx.organization.id,p_actor_id:ctx.user.id,p_channel_ref:metadata.channelId,p_reference:ref,p_payload:payload,p_allow_restricted:canModerate});
    if(error){
      const {data:existing,error:verificationError}=await ctx.db.from("operational_records").select("payload,created_by").eq("organization_id",ctx.organization.id).eq("record_type","messages").eq("reference",ref).maybeSingle();
      const prior=existing?.payload as {file?:{path?:string;sha256?:string};channel?:string}|undefined;
      if(!verificationError&&existing?.created_by===ctx.user.id&&prior?.channel===metadata.channelId&&prior.file?.path===path&&prior.file.sha256===hash)return Response.json({result:existing.payload},{headers:{"Cache-Control":"no-store"}});
      if(!verificationError&&prior?.file?.path!==path)await ctx.db.storage.from("opero-evidence").remove([path]);
      throw new HttpError(409,verificationError?"The upload status is unknown. Retry with the same file.":"The file could not be sent. Retry.");
    }
    const saved=data as {file?:{path?:string}} | null;
    if(!saved?.file?.path)throw new HttpError(500,"The upload status is unknown. Retry with the same file.");
    if(saved.file.path!==path)await ctx.db.storage.from("opero-evidence").remove([path]);
    return Response.json({result:data},{headers:{"Cache-Control":"no-store"}});
  }catch(error){const status=error instanceof HttpError?error.status:error instanceof z.ZodError||error instanceof SyntaxError?400:500;return Response.json({error:error instanceof HttpError?error.message:status===400?"Invalid file or channel details.":"The file could not be sent."},{status,headers:{"Cache-Control":"no-store"}});}
}
