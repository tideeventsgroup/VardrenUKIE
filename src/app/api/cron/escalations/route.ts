import { timingSafeEqual } from "node:crypto";
import { runEscalations } from "@/server/escalation-job";

export const dynamic = "force-dynamic";

function authorised(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${secret}`);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

async function handle(request: Request) {
  if (!authorised(request)) return Response.json({ error: "Not authorised." }, { status: 401 });
  try { return Response.json(await runEscalations()); }
  catch (error) { console.error("Escalation job failed", error instanceof Error ? error.message : "Unknown error"); return Response.json({ error: "The escalation check failed." }, { status: 500 }); }
}
export const GET = handle;
export const POST = handle;
