import {createHash} from "node:crypto";
import {z,ZodError} from "zod";
import {database} from "@/server/database";
import {HttpError,verifySameOrigin,requireLocalUser,provisionIdentity} from "@/server/auth-session";
import {readLimitedBody} from "@/server/http";
import {coarseRole} from "@/server/administration";
export async function POST(request:Request){
  try{
    verifySameOrigin(request);
    const body=z.object({action:z.enum(["view","accept"]),token:z.string().regex(/^[a-f0-9]{64}$/)}).parse(JSON.parse(new TextDecoder().decode(await readLimitedBody(request,2048))));
    const hash=createHash("sha256").update(body.token).digest("hex"),db=database();
    const {data:invite,error}=await db.from("organization_invites").select("*").eq("token_hash",hash).maybeSingle();
    if(error)throw new Error("Invitation lookup failed");
    if(!invite||invite.accepted_at||invite.revoked_at||Date.parse(invite.expires_at)<=Date.now())throw new HttpError(404,"This invitation has expired or is unavailable.");
    if(body.action==="view"){
      const {data:org}=await db.from("organizations").select("name").eq("id",invite.organization_id).single();
      return Response.json({result:{organization:org?.name??"Vardren",email:invite.email,role:invite.role_id}},{headers:{"Cache-Control":"no-store"}});
    }
    const {user}=await requireLocalUser(request.headers);
    if(user.email.toLowerCase()!==invite.email.toLowerCase())throw new HttpError(403,"Sign in using the invited email address.");
    await provisionIdentity(user);
    const {data,error:acceptError}=await db.rpc("accept_organization_invite",{p_token_hash:hash,p_user_id:user.id,p_email:user.email,p_role:coarseRole(invite.role_id)});
    if(acceptError)throw new HttpError(409,"The invitation could not be accepted. Refresh and retry.");
    return Response.json({result:data},{headers:{"Cache-Control":"no-store"}});
  }catch(error){
    return Response.json({error:error instanceof HttpError?error.message:"The invitation could not be processed."},{status:error instanceof HttpError?error.status:error instanceof ZodError||error instanceof SyntaxError?400:500,headers:{"Cache-Control":"no-store"}});
  }
}
