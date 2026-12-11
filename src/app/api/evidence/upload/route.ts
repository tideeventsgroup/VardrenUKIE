import { z } from "zod";
import { context } from "@/server/context";
import { createEvidence } from "@/server/evidence";
import { HttpError, verifySameOrigin, requireLocalUser } from "@/server/auth-session";
import { readLimitedBody } from "@/server/http";

const metadata = z.object({
  organizationId:z.uuid().optional(), siteId:z.uuid(), title:z.string().trim().min(2).max(500),
  kind:z.enum(["photo","cctv","bwv","document","receipt","statement","audio","external"]),
  incident:z.string().max(160).optional(), categories:z.array(z.string().min(1).max(80)).max(20), source:z.enum(["external-link"]).optional(),
});

export async function POST(request: Request) {
  try {
    verifySameOrigin(request);
    await requireLocalUser(request.headers);
    const bytes = await readLimitedBody(request,52*1024*1024);
    const form = await new Request(request.url,{method:"POST",headers:{"Content-Type":request.headers.get("content-type") ?? ""},body:bytes}).formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new HttpError(400,"Choose an evidence file.");
    const data=metadata.parse(JSON.parse(String(form.get("metadata") ?? "{}")));
    const ctx=await context(request.headers,data.organizationId);
    const result=await createEvidence(ctx,{...data,file});
    return Response.json({result},{headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    const status=error instanceof HttpError ? error.status : error instanceof z.ZodError || error instanceof SyntaxError ? 400 : 500;
    return Response.json({error:error instanceof HttpError ? error.message : status===400 ? "Invalid evidence details." : "The file could not be saved. Please retry."},{status,headers:{"Cache-Control":"no-store"}});
  }
}
