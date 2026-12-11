import { z } from "zod";
import { context } from "@/server/context";
import { verifySameOrigin, HttpError } from "@/server/auth-session";
import { readLimitedBody } from "@/server/http";
import { redactEvidence } from "@/server/redaction";

export async function POST(request:Request){
  try{
    verifySameOrigin(request);
    const body=z.object({ref:z.string().min(2).max(160),organizationId:z.uuid().optional(),options:z.unknown()}).parse(JSON.parse(new TextDecoder().decode(await readLimitedBody(request,20000))));
    const ctx=await context(request.headers,body.organizationId);
    return Response.json({result:await redactEvidence(ctx,body.ref,body.options)},{headers:{"Cache-Control":"no-store"}});
  }catch(error){
    return Response.json({error:error instanceof HttpError?error.message:error instanceof z.ZodError?"Check the redaction options.":"The working copy could not be created."},{status:error instanceof HttpError?error.status:error instanceof z.ZodError?400:500,headers:{"Cache-Control":"no-store"}});
  }
}
