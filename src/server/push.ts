import "server-only";
import webpush from "web-push";
import { brandConfigSchema, enforceEntitlements, type Plan } from "@/domain/brand";

type Rows = { from(table: string): { select(cols: string): { eq(col: string, value: string): { eq(col: string, value: string): { maybeSingle(): Promise<{ data: Record<string, unknown> | null }> }; maybeSingle(): Promise<{ data: Record<string, unknown> | null }> } } } };
async function brandAppName(db: unknown, organizationId: string) {
  try {
    const rows = db as Rows;
    const { data: version } = await rows.from("tenant_brand_versions").select("config").eq("organization_id", organizationId).eq("status", "published").maybeSingle();
    if (!version) return "Vardren";
    const { data: entitlement } = await rows.from("tenant_entitlements").select("plan").eq("organization_id", organizationId).maybeSingle();
    const parsed = brandConfigSchema.safeParse(version.config);
    return parsed.success ? enforceEntitlements(parsed.data, ((entitlement?.plan as Plan) ?? "standard")).config.appName.trim() || "Vardren" : "Vardren";
  } catch { return "Vardren"; }
}

type Loose = { from(table: string): { select(cols: string): { eq(col: string, value: string): { in(col: string, values: string[]): Promise<{ data: { endpoint: string; p256dh: string; auth: string }[] | null }> } }; delete(): { eq(col: string, value: string): { eq(col: string, value: string): Promise<unknown> } } } };

/** Sends a generic alert to every registered device of the given users. The text never contains record content. */
export async function sendPush(db: unknown, organizationId: string, userIds: string[], title: string, urgent: boolean) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey || userIds.length === 0) return;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:support@vardren.app", publicKey, privateKey);
  const loose = db as Loose;
  // Notification wording uses the organisation's published application name (Professional and Enterprise). It never carries record content.
  const appName = await brandAppName(db, organizationId);
  const { data } = await loose.from("push_subscriptions").select("endpoint,p256dh,auth").eq("organization_id", organizationId).in("user_id", userIds);
  await Promise.all((data ?? []).map(async (row) => {
    try {
      await webpush.sendNotification({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, JSON.stringify({ title, body: `Open ${appName} to review.`, urgent }), { TTL: 3600, urgency: urgent ? "high" : "normal" });
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) await loose.from("push_subscriptions").delete().eq("endpoint", row.endpoint).eq("organization_id", organizationId);
    }
  }));
}
