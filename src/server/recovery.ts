import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { getLocalAuth } from "@/lib/local-auth/server";
import { HttpError } from "./auth-session";

const hash = (token: string) => createHash("sha256").update(token.replace(/-/g, "").toUpperCase()).digest("hex");

export async function issueRecoveryCodes(userId: string) {
  const { database } = await getLocalAuth();
  if (database.prepare("SELECT id FROM opero_recovery WHERE user_id=? LIMIT 1").get(userId)) return [];
  const codes = Array.from({ length: 8 }, () => randomBytes(16).toString("hex").toUpperCase().match(/.{1,8}/g)!.join("-"));
  database.exec("BEGIN IMMEDIATE");
  try {
    if (database.prepare("SELECT id FROM opero_recovery WHERE user_id=? LIMIT 1").get(userId)) { database.exec("ROLLBACK"); return []; }
    const insert = database.prepare("INSERT INTO opero_recovery(id,user_id,token_hash) VALUES(?,?,?)");
    for (const code of codes) insert.run(randomBytes(16).toString("hex"), userId, hash(code));
    database.exec("COMMIT");
    return codes;
  } catch (error) { database.exec("ROLLBACK"); throw error; }
}

export async function rotateRecoveryCodes(userId: string,password: string) {
  const {database}=await getLocalAuth();
  const id="recovery-rotation:"+userId;
  const now=Date.now();
  database.prepare("INSERT INTO opero_limits(id,attempts,expires_at) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET attempts=CASE WHEN expires_at<? THEN 1 ELSE attempts+1 END, expires_at=CASE WHEN expires_at<? THEN excluded.expires_at ELSE expires_at END").run(id,now+60_000,now,now);
  const rate=database.prepare("SELECT attempts FROM opero_limits WHERE id=?").get(id) as {attempts:number};
  if(rate.attempts>5)throw new HttpError(429,"Too many attempts. Try again in a minute.");
  const account=database.prepare("SELECT password FROM account WHERE userId=? AND providerId='credential'").get(userId) as {password:string}|undefined;
  if(!account||!await verifyPassword({password,hash:account.password}))throw new HttpError(403,"Your current password could not be verified.");
  const codes=Array.from({length:8},()=>randomBytes(16).toString("hex").toUpperCase().match(/.{1,8}/g)!.join("-"));
  database.exec("BEGIN IMMEDIATE");
  try {
    database.prepare("DELETE FROM opero_recovery WHERE user_id=?").run(userId);
    const insert=database.prepare("INSERT INTO opero_recovery(id,user_id,token_hash) VALUES(?,?,?)");
    for(const code of codes)insert.run(randomBytes(16).toString("hex"),userId,hash(code));
    database.exec("COMMIT");
  }catch(error){database.exec("ROLLBACK");throw error;}
  return codes;
}

export async function recoverAccount(email: string, code: string, password: string) {
  const { database } = await getLocalAuth();
  const emailKey = "recovery:" + createHash("sha256").update(email.toLowerCase()).digest("hex");
  const now = Date.now();
  // Persistent per-account and global limits do not trust forwarding headers.
  for (const [id, max] of [[emailKey, 5], ["recovery:global", 100]] as const) {
    database.prepare("INSERT INTO opero_limits(id,attempts,expires_at) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET attempts=CASE WHEN expires_at<? THEN 1 ELSE attempts+1 END, expires_at=CASE WHEN expires_at<? THEN excluded.expires_at ELSE expires_at END")
      .run(id, now + 3600_000, now, now);
    const limit = database.prepare("SELECT attempts FROM opero_limits WHERE id=?").get(id) as { attempts: number };
    if (limit.attempts > max) throw new HttpError(429, "Too many recovery attempts. Try again later.");
  }
  const user = database.prepare('SELECT id FROM user WHERE lower(email)=lower(?)').get(email) as { id: string } | undefined;
  const token = user ? database.prepare("SELECT id FROM opero_recovery WHERE user_id=? AND token_hash=? AND used_at IS NULL").get(user.id, hash(code)) : undefined;
  if (!user || !token) throw new HttpError(400, "The recovery details could not be verified.");
  const passwordHash = await hashPassword(password);
  database.exec("BEGIN IMMEDIATE");
  try {
    const current = database.prepare("SELECT id FROM opero_recovery WHERE user_id=? AND token_hash=? AND used_at IS NULL").get(user.id, hash(code));
    if (!current) throw new HttpError(400, "The recovery details could not be verified.");
    database.prepare('UPDATE account SET password=? WHERE userId=? AND providerId=\'credential\'').run(passwordHash, user.id);
    database.prepare('DELETE FROM session WHERE userId=?').run(user.id);
    database.prepare('DELETE FROM twoFactor WHERE userId=?').run(user.id);
    database.prepare('UPDATE user SET twoFactorEnabled=0 WHERE id=?').run(user.id);
    database.prepare("DELETE FROM opero_recovery WHERE user_id=?").run(user.id);
    database.exec("COMMIT");
  } catch (error) { database.exec("ROLLBACK"); throw error; }
}
