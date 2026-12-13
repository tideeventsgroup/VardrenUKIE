import { z } from "zod";
import { createHash, randomUUID } from "node:crypto";
import { context, can } from "@/server/context";
import { HttpError, requireLocalUser, verifySameOrigin } from "@/server/auth-session";
import { readUploadRequest, resolveUpload } from "@/server/staged-upload";
import { documentFileTypes, validDocumentFile } from "@/domain/document-file";
import { readableChannel, dbOf, fail, notifyChannel } from "@/server/chat";
import { staffMayPost } from "@/domain/chat";

export const maxDuration = 60;

/** Sends a file into a channel. The file goes to private storage first, then the message is posted through the same single entry point as text. */
export async function POST(request: Request) {
  try {
    verifySameOrigin(request); await requireLocalUser(request.headers);
    const upload = await readUploadRequest(request, 11 * 1024 * 1024);
    const metadata = z.object({ organizationId: z.uuid().optional(), expectedUserId: z.uuid(), channelId: z.uuid(), requestId: z.uuid(), visibility: z.enum(["internal", "shared"]).default("internal") }).parse(upload.metadata);
    const ctx = await context(request.headers, metadata.organizationId);
    if (ctx.user.id !== metadata.expectedUserId) throw new HttpError(403, "This upload belongs to another account.");
    const file = await resolveUpload(ctx, upload, 10 * 1024 * 1024, "file");
    const { channel, reader } = await readableChannel(ctx, metadata.channelId);
    if (!staffMayPost(channel, reader)) throw new HttpError(403, "You cannot post in this channel.");
    const lead = can(ctx, "ops.supervise") || can(ctx, "command");
    if (metadata.visibility === "shared" && !lead) throw new HttpError(403, "Only supervisors and control can share a file with a client.");
    const type = z.enum(documentFileTypes).parse(file.type), content = new Uint8Array(await file.arrayBuffer());
    if (!validDocumentFile(content, type)) throw new HttpError(400, "Choose a valid PDF, UTF-8 text file, PNG or JPEG up to 10 MB.");
    const path = ctx.organization.id + "/messages/" + randomUUID();
    const name = file.name.replace(/[^\w. -]/g, "_").slice(0, 160) || "attachment";
    const stored = { path, name, type, size: content.length, sha256: createHash("sha256").update(content).digest("hex") };
    const { error: uploadError } = await ctx.db.storage.from("opero-evidence").upload(path, content, { contentType: type, upsert: false });
    if (uploadError) throw new Error("Attachment upload failed");
    const { data, error } = await dbOf(ctx).rpc("chat_post", {
      p_organization_id: ctx.organization.id, p_channel_id: channel.id, p_sender_kind: "staff", p_user_id: ctx.user.id, p_client_id: null, p_body: "Shared a file",
      p_kind: "message", p_priority: "normal", p_reply_to: null, p_mentions: [], p_file: stored, p_visibility: metadata.visibility, p_client_msg_id: metadata.requestId, p_may_post_restricted: lead,
    });
    if (error) { await ctx.db.storage.from("opero-evidence").remove([path]); throw new HttpError(409, "The file could not be sent. Retry."); }
    const result = data as { id: string; seq: number; duplicate: boolean };
    // A retry of the same request returns the original message; the copy just uploaded is not referenced and is removed.
    if (result.duplicate) await ctx.db.storage.from("opero-evidence").remove([path]);
    else await notifyChannel(dbOf(ctx), ctx.organization.id, channel, { c: channel.id, s: result.seq }, metadata.visibility === "shared");
    fail(null);
    return Response.json({ result: { id: result.id, seq: result.seq, duplicate: result.duplicate } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const status = error instanceof HttpError ? error.status : error instanceof z.ZodError || error instanceof SyntaxError ? 400 : 500;
    return Response.json({ error: error instanceof HttpError ? error.message : status === 400 ? "Invalid file or channel." : "The file could not be sent." }, { status, headers: { "Cache-Control": "no-store" } });
  }
}
