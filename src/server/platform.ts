import "server-only";
import { z } from "zod";
import { createHash, randomBytes } from "node:crypto";
import { database } from "./database";
import { HttpError, provisionIdentity, requireLocalUser } from "./auth-session";
import { requireStepUp } from "./secure-access";
import { isCompanyAddress } from "@/domain/tenant-address";
import { plans } from "@/domain/brand";
import { isSessionLocked } from "./secure-access";

/**
 * Platform Console: the only code that works across companies. It is deliberately narrow.
 *  - Only people whose verified e-mail is in the server setting PLATFORM_ADMIN_EMAILS can use it, and they need an authenticator (two-step sign-in) on.
 *  - To everyone else it answers "Not found", so its existence is not advertised.
 *  - It manages companies (create, plan, suspend, restore) and shows usage COUNTS. It never returns a company's records, messages, people or files.
 *  - Every change needs a fresh PIN confirmation and is written to an audit trail that cannot be edited.
 */
type Db = import("./chat").Db;
export type PlatformAdmin = { id: string; email: string; sessionId: string };

const allowed = () => (process.env.PLATFORM_ADMIN_EMAILS ?? "").split(",").map((item) => item.trim().toLowerCase()).filter(Boolean);

export async function requirePlatformAdmin(headers: Headers): Promise<PlatformAdmin> {
  const session = await requireLocalUser(headers);
  const email = String(session.user.email ?? "").toLowerCase();
  if (!email || !allowed().includes(email)) throw new HttpError(404, "Not found.");
  if (await isSessionLocked(String(session.session.id))) throw new HttpError(423, "This device is locked. Enter your PIN.", { code: "DEVICE_LOCKED" });
  if (!session.user.twoFactorEnabled) throw new HttpError(403, "Turn on two-step sign-in before using the Platform Console.", { code: "MFA_ENROLLMENT_REQUIRED" });
  await provisionIdentity(session.user);
  return { id: session.user.id, email, sessionId: String(session.session.id) };
}

async function record(db: Db, admin: PlatformAdmin, action: string, organization: { id: string; name: string } | null, detail: Record<string, unknown> = {}) {
  const { error } = await db.from("platform_audit").insert({ actor_id: admin.id, actor_email: admin.email, action, organization_id: organization?.id ?? null, organization_name: organization?.name ?? null, detail });
  if (error) throw new Error("The action could not be recorded in the platform audit trail.");
}

const company = z.object({ id: z.uuid() });
const planSchema = z.enum(plans as unknown as [string, ...string[]]);

export async function platformAction(headers: Headers, action: string, input: unknown): Promise<unknown> {
  const admin = await requirePlatformAdmin(headers);
  const db = database() as unknown as Db;
  const write = async () => requireStepUp(admin.id, admin.sessionId);
  const load = async (id: string) => {
    const { data } = await db.from("organizations").select("id,name,slug,suspended_at").eq("id", id).maybeSingle();
    if (!data) throw new HttpError(404, "Company not found.");
    return data as { id: string; name: string; slug: string; suspended_at: string | null };
  };
  switch (action) {
    case "platform.overview": {
      const started = Date.now();
      const [{ data: companies, error }, { data: audit, error: auditError }] = await Promise.all([
        db.rpc("platform_company_overview", {}) as PromiseLike<{ data: unknown[] | null; error: unknown }>,
        db.from("platform_audit").select("id,at,actor_email,action,organization_name,detail").order("at", { ascending: false }).limit(40),
      ]);
      if (error || auditError) throw new Error("The overview could not be loaded.");
      // Health is limited to facts about the platform itself: no company data.
      const health = { databaseMs: Date.now() - started, chatSignalConfigured: (process.env.CHAT_SIGNAL_SECRET ?? "").length >= 32, platformAdmins: allowed().length, serverTime: new Date().toISOString() };
      return { admin: { email: admin.email }, companies: companies ?? [], audit: audit ?? [], health };
    }
    case "platform.createCompany": {
      await write();
      const body = z.object({ name: z.string().trim().min(2).max(120), slug: z.string().trim().toLowerCase(), plan: planSchema.default("standard"), adminEmail: z.email().max(254).optional() }).parse(input);
      if (!isCompanyAddress(body.slug)) throw new HttpError(400, "That company address is reserved or not valid. Use 2 to 63 letters, numbers and hyphens.");
      const { data: created, error } = await db.from("organizations").insert({ name: body.name, slug: body.slug, created_by: admin.id }).select("id,name,slug").single();
      if (error || !created) throw new HttpError(409, "A company with that address already exists.");
      const row = created as { id: string; name: string; slug: string };
      const { error: planError } = await db.from("tenant_entitlements").upsert({ organization_id: row.id, plan: body.plan, updated_by: admin.id }, { onConflict: "organization_id" });
      if (planError) throw new Error("The plan could not be set.");
      let invite: { path: string; expires: string } | null = null;
      if (body.adminEmail) {
        const token = randomBytes(32).toString("hex");
        const expires = new Date(Date.now() + 7 * 864e5).toISOString();
        const { error: inviteError } = await db.from("organization_invites").insert({ organization_id: row.id, email: body.adminEmail.trim().toLowerCase(), role_id: "org-admin", site_ids: [], token_hash: createHash("sha256").update(token).digest("hex"), requested_by: admin.id, expires_at: expires });
        if (inviteError) throw new Error("The first administrator invitation could not be created.");
        invite = { path: `/invite#${token}`, expires };
      }
      await record(db, admin, "Company created", row, { plan: body.plan, firstAdminInvited: Boolean(body.adminEmail) });
      return { company: row, invite };
    }
    case "platform.setPlan": {
      await write();
      const body = company.extend({ plan: planSchema }).parse(input);
      const target = await load(body.id);
      const { error } = await db.from("tenant_entitlements").upsert({ organization_id: target.id, plan: body.plan, updated_by: admin.id, updated_at: new Date().toISOString() }, { onConflict: "organization_id" });
      if (error) throw new Error("The plan could not be changed.");
      await record(db, admin, "Plan changed", target, { plan: body.plan });
      return null;
    }
    case "platform.suspend": {
      await write();
      const body = company.extend({ reason: z.string().trim().min(5).max(300) }).parse(input);
      const target = await load(body.id);
      if (target.suspended_at) throw new HttpError(409, "This company is already suspended.");
      const { error } = await db.from("organizations").update({ suspended_at: new Date().toISOString(), suspended_reason: body.reason, suspended_by: admin.id }).eq("id", target.id);
      if (error) throw new Error("The company could not be suspended.");
      await record(db, admin, "Company suspended", target, { reason: body.reason });
      return null;
    }
    case "platform.restore": {
      await write();
      const body = company.parse(input);
      const target = await load(body.id);
      if (!target.suspended_at) throw new HttpError(409, "This company is not suspended.");
      const { error } = await db.from("organizations").update({ suspended_at: null, suspended_reason: null, suspended_by: null }).eq("id", target.id);
      if (error) throw new Error("The company could not be restored.");
      await record(db, admin, "Company restored", target);
      return null;
    }
    default: throw new HttpError(404, "Not found.");
  }
}
