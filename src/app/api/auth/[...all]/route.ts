import { getLocalAuth } from "@/lib/local-auth/server";


async function handle(request: Request) {
  const { auth } = await getLocalAuth();
  return auth.handler(request);
}
export const GET = handle;
export const POST = handle;
