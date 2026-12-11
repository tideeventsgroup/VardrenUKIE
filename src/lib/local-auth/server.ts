import "server-only";
import { createLocalAuth } from "./core";

const cache = globalThis as typeof globalThis & { operoLocalAuth?: ReturnType<typeof createLocalAuth> };
export function getLocalAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const url = process.env.BETTER_AUTH_URL;
  const databaseUrl = process.env.DATABASE_URL;
  if (!secret || !url || !databaseUrl) throw new Error("Authentication is not configured: set BETTER_AUTH_SECRET, BETTER_AUTH_URL and DATABASE_URL.");
  cache.operoLocalAuth ??= createLocalAuth(databaseUrl, secret, url).catch((error) => {
    cache.operoLocalAuth = undefined;
    throw error;
  });
  return cache.operoLocalAuth;
}
