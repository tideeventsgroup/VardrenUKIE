import "server-only";
import { resolve } from "node:path";
import { createLocalAuth } from "./core";

const cache=globalThis as typeof globalThis & {operoLocalAuth?:ReturnType<typeof createLocalAuth>};
export function getLocalAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const url = process.env.BETTER_AUTH_URL;
  if (!secret || !url) throw new Error("Local authentication is not configured in Credentials Manager.");
  cache.operoLocalAuth ??= createLocalAuth(resolve(process.cwd(), ".data/opero-auth.sqlite"), secret, url).catch((error)=>{
    cache.operoLocalAuth=undefined;
    throw error;
  });
  return cache.operoLocalAuth;
}
