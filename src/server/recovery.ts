import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { getLocalAuth } from "@/lib/local-auth/server";
import { countAttempt } from "./rate-limit";
import { HttpError } from "./auth-session";

const hash = (token: string) => createHash("sha256").update(token.replace(/-/g, "").toUpperCase()).digest("hex");
const newCodes = () => Array.from({ length: 8 }, () => randomBytes(16).toString("hex").toUpperCase().match(/.{1,8}/g)!.join("-"));

export async function issueRecoveryCodes(userId: string) {
  const { database } = await getLocalAuth();
  if (await database.get("SELECT id FROM vardren_recovery WHERE user_id=? LIMIT 1", [userId])) return [];
  const codes = newCodes();
  return database.transaction(async (tx) => {
    await tx.run("SELECT pg_advisory_xact_lock(hashtext(?))", ["recovery:" + userId]);
    if (await tx.get("SELECT id FROM vardren_recovery WHERE user_id=? LIMIT 1", [userId])) return [];
    for (const code of codes) await tx.run("INSERT INTO vardren_recovery(id,user_id,token_hash) VALUES(?,?,?)", [randomBytes(16).toString("hex"), userId, hash(code)]);
    return codes;
  });
}

export async function rotateRecoveryCodes(userId: string, password: string) {
  const { database } = await getLocalAuth();
  if (await countAttempt(database, "recovery-rotation:" + userId, 60_000) > 5) throw new HttpError(429, "Too many attempts. Try again in a minute.");
  const account = await database.get<{ password: string }>(`SELECT password FROM "account" WHERE "userId"::text=? AND "providerId"='credential'`, [userId]);
  if (!account || !await verifyPassword({ password, hash: account.password })) throw new HttpError(403, "Your current password could not be verified.");
  const codes = newCodes();
  await database.transaction(async (tx) => {
    await tx.run("DELETE FROM vardren_recovery WHERE user_id=?", [userId]);
    for (const code of codes) await tx.run("INSERT INTO vardren_recovery(id,user_id,token_hash) VALUES(?,?,?)", [randomBytes(16).toString("hex"), userId, hash(code)]);
  });
  return codes;
}

export async function recoverAccount(email: string, code: string, password: string) {
  const { database } = await getLocalAuth();
  const emailKey = "recovery:" + createHash("sha256").update(email.toLowerCase()).digest("hex");
  // Persistent per-account and global limits do not trust forwarding headers.
  for (const [id, max] of [[emailKey, 5], ["recovery:global", 100]] as const) {
    if (await countAttempt(database, id, 3600_000) > max) throw new HttpError(429, "Too many recovery attempts. Try again later.");
  }
  const user = await database.get<{ id: string }>(`SELECT id::text AS id FROM "user" WHERE lower(email)=lower(?)`, [email]);
  const token = user ? await database.get("SELECT id FROM vardren_recovery WHERE user_id=? AND token_hash=? AND used_at IS NULL", [user.id, hash(code)]) : undefined;
  if (!user || !token) throw new HttpError(400, "The recovery details could not be verified.");
  const passwordHash = await hashPassword(password);
  await database.transaction(async (tx) => {
    const current = await tx.get("SELECT id FROM vardren_recovery WHERE user_id=? AND token_hash=? AND used_at IS NULL FOR UPDATE", [user.id, hash(code)]);
    if (!current) throw new HttpError(400, "The recovery details could not be verified.");
    await tx.run(`UPDATE "account" SET password=? WHERE "userId"::text=? AND "providerId"='credential'`, [passwordHash, user.id]);
    await tx.run(`DELETE FROM "session" WHERE "userId"::text=?`, [user.id]);
    await tx.run(`DELETE FROM "twoFactor" WHERE "userId"::text=?`, [user.id]);
    await tx.run(`UPDATE "user" SET "twoFactorEnabled"=false WHERE id::text=?`, [user.id]);
    await tx.run("DELETE FROM vardren_recovery WHERE user_id=?", [user.id]);
  });
}
