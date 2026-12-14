import "server-only";
import type { AuthDatabase } from "@/lib/local-auth/core";

/** Counts an attempt in a fixed window and returns how many have been made in it. */
export async function countAttempt(database: AuthDatabase, id: string, windowMs: number) {
  const now = Date.now();
  const row = await database.get<{ attempts: number }>(
    `INSERT INTO vardren_limits(id,attempts,expires_at) VALUES(?,1,?)
     ON CONFLICT(id) DO UPDATE SET
       attempts=CASE WHEN vardren_limits.expires_at<? THEN 1 ELSE vardren_limits.attempts+1 END,
       expires_at=CASE WHEN vardren_limits.expires_at<? THEN EXCLUDED.expires_at ELSE vardren_limits.expires_at END
     RETURNING attempts`, [id, now + windowMs, now, now]);
  return Number(row?.attempts ?? 1);
}
