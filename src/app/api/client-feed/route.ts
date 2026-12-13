/** Retired: client links now use /api/client-chat. Old links return a clear message instead of an error page. */
export async function POST() {
  return Response.json({ error: "This link is no longer available. Ask your security contact for a new one." }, { status: 410, headers: { "Cache-Control": "no-store" } });
}
