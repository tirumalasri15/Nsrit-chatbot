import { Router } from "express";
import {
  getSupabaseAdmin,
  requireAuth,
  type AuthenticatedRequest,
  type AppRole,
} from "../supabaseAdmin.js";
import {
  dispatchNotifications,
  getVapidConfig,
  processScheduledNotifications,
  type AudienceSpec,
} from "../notifications.js";
import { invalidateChatKnowledgeCache } from "../chatContext.js";

export function createNotificationsRouter(): Router {
  const router = Router();

  // Opportunistically flush due scheduled notifications for Vercel environments without high-frequency crons
  async function flushDueScheduledSafely() {
    const supabase = getSupabaseAdmin();
    if (!supabase) return;
    try {
      await processScheduledNotifications(supabase);
    } catch (err) {
      console.warn("[notifications] Opportunistic scheduled flush warning:", err);
    }
  }

  // Get current user's persistent notifications
  router.get("/", requireAuth(), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;

    await flushDueScheduledSafely();

    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", profile.id)
      .in("delivery_status", ["sent", "pending"])
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    const notifications = data || [];
    const unreadCount = notifications.filter((n: any) => !n.read).length;
    return res.json({ notifications, unreadCount });
  });

  // Mark one notification read (strictly scoped to caller's user_id)
  router.patch("/:id/read", requireAuth(), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;
    const { id } = req.params;

    const { data, error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("id", id)
      .eq("user_id", profile.id)
      .select("id")
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    if (!data) {
      return res.status(404).json({ error: "Notification not found." });
    }
    return res.json({ ok: true });
  });

  // Mark all notifications read for current user
  router.post("/read-all", requireAuth(), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;

    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", profile.id)
      .eq("read", false);

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.json({ ok: true });
  });

  // List active recipient directory for COE targeting
  router.get("/recipients", requireAuth(["coe"]), async (_req, res) => {
    const supabase = getSupabaseAdmin()!;
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, roll_number, branch_code, active")
      .eq("active", true)
      .order("role", { ascending: true })
      .order("full_name", { ascending: true });

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.json({ users: data || [] });
  });

  // COE-controlled targeted / scheduled notification publisher
  router.post("/send", requireAuth(["coe"]), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;

    const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    const audienceType = req.body?.audienceType as AudienceSpec["type"] | undefined;
    const branchCode =
      typeof req.body?.branchCode === "string" && req.body.branchCode.trim()
        ? req.body.branchCode.trim().toUpperCase()
        : null;
    const role = ["student", "staff", "coe"].includes(req.body?.role)
      ? (req.body.role as AppRole)
      : undefined;
    const userIds = Array.isArray(req.body?.userIds)
      ? req.body.userIds.filter((id: unknown) => typeof id === "string" && id.trim().length > 0)
      : undefined;
    const type = ["info", "success", "warning", "danger"].includes(req.body?.type)
      ? req.body.type
      : "info";
    const category = typeof req.body?.category === "string" && req.body.category.trim()
      ? req.body.category.trim()
      : "coe_notice";
    const link = typeof req.body?.link === "string" && req.body.link.trim()
      ? req.body.link.trim()
      : null;
    const scheduledFor =
      typeof req.body?.scheduledFor === "string" && req.body.scheduledFor.trim()
        ? req.body.scheduledFor.trim()
        : null;
    const sendPush = req.body?.sendPush !== false;
    const sendEmail = Boolean(req.body?.sendEmail);

    if (!title || !message) {
      return res.status(400).json({ error: "Notification title and message are required." });
    }
    if (
      !audienceType ||
      !["users", "all_students", "all_staff", "all", "department", "role"].includes(audienceType)
    ) {
      return res.status(400).json({ error: "Invalid audienceType." });
    }
    if (audienceType === "users" && (!userIds || userIds.length === 0)) {
      return res.status(400).json({ error: "Select at least one recipient user." });
    }
    if (audienceType === "department" && !branchCode) {
      return res.status(400).json({ error: "Department branchCode is required." });
    }
    if (scheduledFor && Number.isNaN(new Date(scheduledFor).getTime())) {
      return res.status(400).json({ error: "Invalid scheduledFor timestamp." });
    }

    try {
      const dedupeKeyPrefix = `coe:${Date.now()}:${profile.id.slice(0, 8)}`;
      const summary = await dispatchNotifications(supabase, {
        title,
        message,
        link,
        type,
        category,
        createdBy: profile.id,
        audience: {
          type: audienceType,
          userIds,
          role,
          branchCode,
        },
        scheduledFor,
        dedupeKeyPrefix,
        sendPush,
        sendEmail,
        metadata: {
          audienceType,
          branchCode,
          issuedBy: profile.full_name,
        },
      });

      await supabase.from("audit_log").insert({
        actor_id: profile.id,
        actor_name: profile.full_name,
        action: summary.scheduled ? "Notification Scheduled" : "Notification Published",
        target_id: dedupeKeyPrefix,
        metadata: { title, audienceType, branchCode, totalTargeted: summary.totalTargeted },
      });

      invalidateChatKnowledgeCache();

      return res.status(201).json({ summary });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Failed to send notifications." });
    }
  });

  // Delivery & read tracking analytics for COE
  router.get("/sent", requireAuth(["coe"]), async (_req, res) => {
    const supabase = getSupabaseAdmin()!;

    await flushDueScheduledSafely();

    const { data: rows, error } = await supabase
      .from("notifications")
      .select(
        "id, user_id, title, message, type, category, target_role, scheduled_for, sent_at, delivery_status, delivery_error, read, created_at, profiles!notifications_user_id_fkey(full_name, email, role, roll_number, branch_code)"
      )
      .not("created_by", "is", null)
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    const notifIds = (rows || []).map((r: any) => r.id);
    const deliveriesByNotif = new Map<string, any[]>();
    if (notifIds.length > 0) {
      const { data: dels } = await supabase
        .from("notification_deliveries")
        .select("notification_id, channel, status, error_message, attempted_at")
        .in("notification_id", notifIds);
      for (const d of dels || []) {
        const list = deliveriesByNotif.get(d.notification_id) || [];
        list.push(d);
        deliveriesByNotif.set(d.notification_id, list);
      }
    }

    const items = (rows || []).map((r: any) => ({
      ...r,
      deliveries: deliveriesByNotif.get(r.id) || [],
    }));

    return res.json({ items });
  });

  // Manual or Cron scheduled notification processor
  router.post("/process-scheduled", async (req, res) => {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const authHeader = req.headers.authorization || "";
    const bearer = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.status(503).json({ error: "Database not configured." });
    }

    let authorized = Boolean(cronSecret && bearer === cronSecret);
    if (!authorized && bearer) {
      const { data } = await supabase.auth.getUser(bearer);
      if (data?.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, active")
          .eq("id", data.user.id)
          .maybeSingle<{ role: AppRole; active: boolean }>();
        authorized = Boolean(profile?.active && profile.role === "coe");
      }
    }

    if (!authorized) {
      return res.status(401).json({ error: "Unauthorized scheduled processor request." });
    }

    const stats = await processScheduledNotifications(supabase);
    return res.json({ ok: true, ...stats });
  });

  // Web Push public VAPID key lookup
  router.get("/push/vapid-public-key", requireAuth(), (_req, res) => {
    const cfg = getVapidConfig();
    return res.json({
      configured: cfg.configured,
      publicKey: cfg.configured ? cfg.publicKey : null,
    });
  });

  // Save authenticated user's browser Push subscription
  router.post("/push/subscribe", requireAuth(), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;

    const subscription = req.body?.subscription || req.body;
    const endpoint = typeof subscription?.endpoint === "string" ? subscription.endpoint.trim() : "";
    const p256dh = typeof subscription?.keys?.p256dh === "string" ? subscription.keys.p256dh.trim() : "";
    const auth = typeof subscription?.keys?.auth === "string" ? subscription.keys.auth.trim() : "";

    if (!endpoint || !p256dh || !auth) {
      return res.status(400).json({ error: "Invalid Web Push subscription payload." });
    }

    const { error } = await supabase.from("push_subscriptions").upsert(
      {
        user_id: profile.id,
        endpoint,
        p256dh,
        auth,
        user_agent: String(req.headers["user-agent"] || "").slice(0, 250),
        active: true,
        last_used_at: new Date().toISOString(),
      },
      { onConflict: "endpoint" }
    );

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.status(201).json({ ok: true });
  });

  // Unsubscribe / deactivate browser push subscription owned by current user
  router.delete("/push/unsubscribe", requireAuth(), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;

    const endpoint = typeof req.body?.endpoint === "string" ? req.body.endpoint.trim() : "";
    if (!endpoint) {
      return res.status(400).json({ error: "Subscription endpoint is required." });
    }

    const { error } = await supabase
      .from("push_subscriptions")
      .update({ active: false })
      .eq("user_id", profile.id)
      .eq("endpoint", endpoint);

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.json({ ok: true });
  });

  return router;
}
