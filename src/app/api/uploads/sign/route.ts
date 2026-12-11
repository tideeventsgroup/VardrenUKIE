import { z } from "zod";
import { randomUUID } from "node:crypto";
import { context } from "@/server/context";
import { HttpError, verifySameOrigin, requireLocalUser } from "@/server/auth-session";
import { readLimitedBody } from "@/server/http";
import { bucket, stagingPrefix } from "@/server/staged-upload";

export async function POST(request: Request) {
  try {
    verifySameOrigin(request);
    await requireLocalUser(request.headers);
    const body = z.object({ organizationId: z.uuid().optional(), size: z.number().int().min(1).max(52 * 1024 * 1024) })
      .parse(JSON.parse(new TextDecoder().decode(await readLimitedBody(request, 5000))));
    const ctx = await context(request.headers, body.organizationId);
    const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!publishableKey || !process.env.SUPABASE_URL) throw new HttpError(503, "Large uploads are not configured on this server.");
    const path = stagingPrefix(ctx) + randomUUID();
    const { data, error } = await ctx.db.storage.from(bucket).createSignedUploadUrl(path);
    if (error || !data) throw new Error("Could not prepare the upload.");
    return Response.json({ result: { path, token: data.token, bucket, supabaseUrl: process.env.SUPABASE_URL, publishableKey } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const status = error instanceof HttpError ? error.status : error instanceof z.ZodError || error instanceof SyntaxError ? 400 : 500;
    return Response.json({ error: error instanceof HttpError ? error.message : status === 400 ? "Invalid upload request." : "The upload could not be prepared." }, { status, headers: { "Cache-Control": "no-store" } });
  }
}
