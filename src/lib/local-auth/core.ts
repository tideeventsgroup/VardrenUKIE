import { betterAuth } from "better-auth";
import { twoFactor } from "better-auth/plugins";
import { getMigrations } from "better-auth/db/migration";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, chmodSync } from "node:fs";
import { dirname } from "node:path";

export async function createLocalAuth(databasePath: string, secret: string, baseURL: string) {
  if (secret.length < 48) throw new Error("Local authentication requires a strong, persistent server secret.");
  mkdirSync(dirname(databasePath), { recursive: true, mode: 0o700 });
  chmodSync(dirname(databasePath), 0o700);
  const database = new DatabaseSync(databasePath);
  chmodSync(databasePath, 0o600);
  database.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;");
  const auth = betterAuth({
    appName: "Opero",
    baseURL,
    secret,
    database,
    trustedOrigins: [new URL(baseURL).origin],
    emailAndPassword: { enabled: true, minPasswordLength: 12, maxPasswordLength: 128, revokeSessionsOnPasswordReset: true },
    session: { expiresIn: 8 * 60 * 60, disableSessionRefresh:true, freshAge: 15 * 60, cookieCache: { enabled: false } },
    rateLimit: {
      enabled: true, storage: "database", window: 60, max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 3600, max: 3 },
        "/two-factor/*": { window: 60, max: 5 },
      },
    },
    advanced: {
      database: { generateId: "uuid" },
      cookiePrefix: "opero",
      useSecureCookies: new URL(baseURL).protocol === "https:",
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
      // The local server does not trust client-supplied forwarding headers.
      ipAddress: { ipAddressHeaders: [] },
    },
    plugins: [twoFactor({ issuer: "Opero" })],
  });
  const migrations = await getMigrations(auth.options);
  await migrations.runMigrations();
  database.exec(`CREATE TABLE IF NOT EXISTS opero_recovery (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE, used_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS opero_limits (
    id TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires_at INTEGER NOT NULL
  );`);
  return { auth, database };
}
