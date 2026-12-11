import "server-only";
import { HttpError } from "./auth-session";
import type { Context } from "./context";

/**
 * Media redaction needs Python and FFmpeg, which Vercel functions do not provide.
 * The processing code is kept in `media-process.ts` for a dedicated worker service.
 */
export async function redactEvidence(_ctx: Context, _ref: string, _input: unknown): Promise<never> {
  throw new HttpError(501, "Media redaction is not available in this deployment.");
}
