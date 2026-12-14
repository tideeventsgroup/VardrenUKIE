import { z, ZodError } from "zod";
import { verifySameOrigin, HttpError } from "@/server/auth-session";
import { context } from "@/server/context";
import { readLimitedBody } from "@/server/http";
import { suiteAction } from "@/server/suite";

const envelope = z.object({ action: z.string().max(60).regex(/^[a-z]+\.[A-Za-z]+$/), organizationId: z.uuid().optional(), input: z.unknown() });

export async function POST(request: Request) {
  try {
    verifySameOrigin(request);
    const raw = await readLimitedBody(request, 512 * 1024);
    const { action, organizationId, input } = envelope.parse(JSON.parse(new TextDecoder().decode(raw)));
    const ctx = await context(request.headers, organizationId);
    const result = await suiteAction(ctx, action, input);
    return Response.json({ result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ZodError || error instanceof SyntaxError) return Response.json({ error: "Invalid request. Check the supplied values." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    if (error instanceof HttpError) return Response.json({ error: error.message, details: error.details }, { status: error.status, headers: { "Cache-Control": "no-store" } });
    console.error("Vardren suite request failed", error instanceof Error ? error.message : "Unknown server error");
    return Response.json({ error: "This operation could not be completed. Please retry." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
