import { timingSafeEqual } from "node:crypto";

function authorised(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${secret}`);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

async function handle(request: Request) {
  if (!authorised(request)) return Response.json({ error: "Not authorised." }, { status: 401 });
  // Retired: messaging no longer has acknowledgements, so there is nothing to escalate.
  return Response.json({ retired: true });
}
export const GET = handle;
export const POST = handle;
