import { z, ZodError } from "zod";
import { verifySameOrigin, HttpError } from "@/server/auth-session";
import { readLimitedBody } from "@/server/http";
import { redeemSupportCode } from "@/server/platform";

export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    verifySameOrigin(request);
    const raw = await readLimitedBody(request, 4 * 1024);
    const { code } = z.object({ code: z.string().min(8).max(40) }).parse(JSON.parse(new TextDecoder().decode(raw)));
    return Response.json({ result: await redeemSupportCode(request.headers, code) }, { headers });
  } catch (error) {
    if (error instanceof ZodError || error instanceof SyntaxError) return Response.json({ error: "Enter the support code." }, { status: 400, headers });
    if (error instanceof HttpError) return Response.json({ error: error.message, details: error.details }, { status: error.status, headers });
    console.error("Support code failed", error instanceof Error ? error.message : "Unknown error");
    return Response.json({ error: "This could not be completed. Retry." }, { status: 500, headers });
  }
}
