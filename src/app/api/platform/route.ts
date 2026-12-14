import { z, ZodError } from "zod";
import { verifySameOrigin, HttpError } from "@/server/auth-session";
import { readLimitedBody } from "@/server/http";
import { platformAction } from "@/server/platform";

const envelope = z.object({ action: z.string().max(60), input: z.unknown() });

export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    verifySameOrigin(request);
    const raw = await readLimitedBody(request, 64 * 1024);
    const { action, input } = envelope.parse(JSON.parse(new TextDecoder().decode(raw)));
    return Response.json({ result: await platformAction(request.headers, action, input) }, { headers });
  } catch (error) {
    if (error instanceof ZodError || error instanceof SyntaxError) return Response.json({ error: "Invalid request." }, { status: 400, headers });
    if (error instanceof HttpError) return Response.json({ error: error.message, details: error.details }, { status: error.status, headers });
    console.error("Platform request failed", error instanceof Error ? error.message : "Unknown error");
    return Response.json({ error: "This operation could not be completed. Please retry." }, { status: 500, headers });
  }
}
