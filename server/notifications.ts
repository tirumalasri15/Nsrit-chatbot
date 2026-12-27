import type { SupabaseClient } from "@supabase/supabase-js";
import * as webpushMod from "web-push";
import { getEmailProvider } from "./emailProvider.js";
import type { AppRole } from "./supabaseAdmin.js";

const webpush = ((webpushMod as any).default || webpushMod) as typeof import("web-push");

export interface AudienceSpec {
  type: "users" | "all_students" | "all_staff" | "all" | "department" | "role";
  userIds?: string[];
  role?: AppRole;
  branchCode?: string | null;
}

export interface DispatchNotificationInput {
  title: string;
  message: string;
  link?: string | null;
  type?: "info" | "success" | "warning" | "danger";
  category?: string;
  referenceType?: string | null;
  referenceId?: string | null;
  createdBy?: string | null;
  audience: AudienceSpec;
  scheduledFor?: string | null;
  dedupeKeyPrefix?: string | null;
  sendPush?: boolean;
  sendEmail?: boolean;
  metadata?: Record<string, any>;
}

export interface DispatchSummary {
  totalTargeted: number;
  created: number;
  skippedDuplicates: number;
  scheduled: boolean;
  pushSent: number;
  pushFailed: number;
  emailSent: number;
  emailFailed: number;
  emailSkipped: number;
}

export function getVapidConfig() {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || "").trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const subject = (process.env.VAPID_SUBJECT || "mailto:examcell@nsrit.edu.in").trim();
  return {
    publicKey,
    privateKey,
    subject,
    configured: Boolean(publicKey && privateKey),
  };
}

function configureWebPush(): boolean {
  const cfg = getVapidConfig();
  if (!cfg.configured) return false;
  try {
    webpush.setVapidDetails(cfg.subject, cfg.publicKey, cfg.privateKey);
    return true;
  } catch (err) {
    console.warn("[web-push] Invalid VAPID configuration:", err);
    return false;
  }
}

interface TargetUser {
  id: string;
  email: string | null;
  full_name: string;
  role: AppRole;
  branch_code: string | null;
}

export async function resolveAudienceUsers(
  supabase: SupabaseClient,
  audience: AudienceSpec
): Promise<TargetUser[]> {
  let query = supabase
    .from("profiles")
    .select("id, email, full_name, role, branch_code")
    .eq("active", true);

  if (audience.type === "users") {
    const ids = (audience.userIds || []).filter(Boolean);
    if (ids.length === 0) return [];
    query = query.in("id", ids);
  } else if (audience.type === "all_students") {
    query = query.eq("role", "student");
  } else if (audience.type === "all_staff") {
    query = query.eq("role", "staff");
  } else if (audience.type === "role") {
    if (audience.role) query = query.eq("role", audience.role);
    if (audience.branchCode) query = query.eq("branch_code", audience.branchCode);
  } else if (audience.type === "department") {
    if (audience.branchCode) query = query.eq("branch_code", audience.branchCode);
    if (audience.role) query = query.eq("role", audience.role);
  } else if (audience.type === "all") {
    if (audience.branchCode) query = query.eq("branch_code", audience.branchCode);
  }

  const { data, error } = await query.returns<TargetUser[]>();
  if (error) {
    throw new Error(`Failed to resolve notification audience: ${error.message}`);
  }
  return data || [];
}

async function deliverChannelsForRows(
  supabase: SupabaseClient,
  rows: Array<{
    id: string;
    user_id: string;
    title: string;
    message: string;
    link: string | null;
    type: string;
    category: string;
  }>,
  userMap: Map<string, TargetUser>,
  options: { sendPush: boolean; sendEmail: boolean }
): Promise<{
  pushSent: number;
  pushFailed: number;
  emailSent: number;
  emailFailed: number;
  emailSkipped: number;
}> {
  const result = {
    pushSent: 0,
    pushFailed: 0,
    emailSent: 0,
    emailFailed: 0,
    emailSkipped: 0,
  };

  if (rows.length === 0) return result;

  const deliveryLogs: Array<{
    notification_id: string;
    user_id: string;
    channel: "in_app" | "push" | "email";
    status: "sent" | "failed" | "skipped";
    error_message?: string | null;
    provider_message_id?: string | null;
  }> = [];

  for (const row of rows) {
    deliveryLogs.push({
      notification_id: row.id,
      user_id: row.user_id,
      channel: "in_app",
      status: "sent",
    });
  }

  // Browser Web Push
  if (options.sendPush && configureWebPush()) {
    const userIds = Array.from(new Set(rows.map((r) => r.user_id)));
    const { data: subs } = await supabase
      .from("push_subscriptions")
      .select("id, user_id, endpoint, p256dh, auth")
      .in("user_id", userIds)
      .eq("active", true);

    const subsByUser = new Map<string, typeof subs>();
    for (const sub of subs || []) {
      const list = subsByUser.get(sub.user_id) || [];
      list.push(sub);
      subsByUser.set(sub.user_id, list);
    }

    for (const row of rows) {
      const userSubs = subsByUser.get(row.user_id) || [];
      for (const sub of userSubs) {
        const payload = JSON.stringify({
          title: row.title,
          body: row.message,
          url: row.link || "/",
          tag: `nsrit-ems-${row.id}`,
        });
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload
          );
          result.pushSent += 1;
          await supabase
            .from("push_subscriptions")
            .update({ last_used_at: new Date().toISOString() })
            .eq("id", sub.id);
          deliveryLogs.push({
            notification_id: row.id,
            user_id: row.user_id,
            channel: "push",
            status: "sent",
          });
        } catch (err: any) {
          result.pushFailed += 1;
          const statusCode = err?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            await supabase
              .from("push_subscriptions")
              .update({ active: false })
              .eq("id", sub.id);
          }
          deliveryLogs.push({
            notification_id: row.id,
            user_id: row.user_id,
            channel: "push",
            status: "failed",
            error_message: err?.message || `Push HTTP ${statusCode || "error"}`,
          });
        }
      }
    }
  }

  // Email delivery (optional via provider abstraction)
  if (options.sendEmail) {
    const emailProvider = getEmailProvider();
    for (const row of rows) {
      const recipient = userMap.get(row.user_id);
      if (!recipient?.email) {
        result.emailSkipped += 1;
        deliveryLogs.push({
          notification_id: row.id,
          user_id: row.user_id,
          channel: "email",
          status: "skipped",
          error_message: "User has no email address.",
        });
        continue;
      }

      if (!emailProvider.isConfigured) {
        result.emailSkipped += 1;
        deliveryLogs.push({
          notification_id: row.id,
          user_id: row.user_id,
          channel: "email",
          status: "skipped",
          error_message: "Email provider not configured.",
        });
        continue;
      }

      const emailRes = await emailProvider.send({
        to: recipient.email,
        subject: `[NSRIT EMS] ${row.title}`,
        text: `${row.title}\n\n${row.message}\n\nNSRIT Examination Cell`,
        html: `<div style="font-family:sans-serif;max-width:560px">
          <h2 style="color:#1E3A5F;margin:0 0 8px">${row.title}</h2>
          <p style="color:#334155;line-height:1.5">${row.message}</p>
          <p style="color:#64748B;font-size:12px;margin-top:16px">NSRIT Autonomous Examination Cell</p>
        </div>`,
      });

      if (emailRes.status === "sent") result.emailSent += 1;
      else if (emailRes.status === "failed") result.emailFailed += 1;
      else result.emailSkipped += 1;

      deliveryLogs.push({
        notification_id: row.id,
        user_id: row.user_id,
        channel: "email",
        status: emailRes.status,
        error_message: emailRes.error || null,
        provider_message_id: emailRes.messageId || null,
      });
    }
  }

  if (deliveryLogs.length > 0) {
    const { error: delivErr } = await supabase
      .from("notification_deliveries")
      .insert(deliveryLogs);
    if (delivErr) {
      console.warn("[notifications] Failed saving notification_deliveries:", delivErr.message);
    }
  }

  return result;
}

export async function dispatchNotifications(
  supabase: SupabaseClient,
  input: DispatchNotificationInput
): Promise<DispatchSummary> {
  const recipients = await resolveAudienceUsers(supabase, input.audience);
  const summary: DispatchSummary = {
    totalTargeted: recipients.length,
    created: 0,
    skippedDuplicates: 0,
    scheduled: false,
    pushSent: 0,
    pushFailed: 0,
    emailSent: 0,
    emailFailed: 0,
    emailSkipped: 0,
  };

  if (recipients.length === 0) return summary;

  const now = new Date();
  const scheduledDate = input.scheduledFor ? new Date(input.scheduledFor) : null;
  const isFutureSchedule = Boolean(
    scheduledDate && !Number.isNaN(scheduledDate.getTime()) && scheduledDate.getTime() > now.getTime() + 5000
  );
  summary.scheduled = isFutureSchedule;

  const userMap = new Map(recipients.map((u) => [u.id, u]));
  const rowsToInsert = recipients.map((u) => ({
    user_id: u.id,
    title: input.title,
    message: input.message,
    link: input.link || null,
    read: false,
    type: input.type || "info",
    category: input.category || "general",
    target_role: input.audience.role || (input.audience.type === "all_students" ? "student" : input.audience.type === "all_staff" ? "staff" : null),
    reference_type: input.referenceType || null,
    reference_id: input.referenceId || null,
    scheduled_for: isFutureSchedule ? scheduledDate!.toISOString() : null,
    sent_at: isFutureSchedule ? null : now.toISOString(),
    delivery_status: isFutureSchedule ? "scheduled" : "sent",
    dedupe_key: input.dedupeKeyPrefix ? `${input.dedupeKeyPrefix}:${u.id}` : null,
    created_by: input.createdBy || null,
    metadata: {
      ...(input.metadata || {}),
      sendPush: input.sendPush !== false,
      sendEmail: Boolean(input.sendEmail),
    },
  }));

  // Prevent duplicates cleanly when dedupeKeyPrefix is provided
  let finalRowsToInsert = rowsToInsert;
  if (input.dedupeKeyPrefix) {
    const dedupeKeys = rowsToInsert.map((r) => r.dedupe_key!).filter(Boolean);
    const { data: existingDupes } = await supabase
      .from("notifications")
      .select("dedupe_key")
      .in("dedupe_key", dedupeKeys);
    const existingSet = new Set((existingDupes || []).map((d: any) => d.dedupe_key));
    finalRowsToInsert = rowsToInsert.filter((r) => !r.dedupe_key || !existingSet.has(r.dedupe_key));
    summary.skippedDuplicates = rowsToInsert.length - finalRowsToInsert.length;
  }

  if (finalRowsToInsert.length === 0) return summary;

  const { data: inserted, error: insertErr } = await supabase
    .from("notifications")
    .insert(finalRowsToInsert)
    .select("id, user_id, title, message, link, type, category");

  if (insertErr) {
    throw new Error(`Failed inserting notifications: ${insertErr.message}`);
  }

  const insertedRows = (inserted || []) as Array<{
    id: string;
    user_id: string;
    title: string;
    message: string;
    link: string | null;
    type: string;
    category: string;
  }>;
  summary.created = insertedRows.length;

  if (!isFutureSchedule && insertedRows.length > 0) {
    const channelStats = await deliverChannelsForRows(supabase, insertedRows, userMap, {
      sendPush: input.sendPush !== false,
      sendEmail: Boolean(input.sendEmail),
    });
    Object.assign(summary, channelStats);
  }

  return summary;
}

/** Processes due scheduled notifications and returns counts processed. */
export async function processScheduledNotifications(supabase: SupabaseClient): Promise<{
  processed: number;
  pushSent: number;
  emailSent: number;
}> {
  const nowIso = new Date().toISOString();
  const { data: dueRows, error } = await supabase
    .from("notifications")
    .select("id, user_id, title, message, link, type, category, metadata")
    .eq("delivery_status", "scheduled")
    .lte("scheduled_for", nowIso)
    .limit(200);

  if (error || !dueRows || dueRows.length === 0) {
    return { processed: 0, pushSent: 0, emailSent: 0 };
  }

  const dueIds = dueRows.map((r: any) => r.id);
  const { data: claimedRows } = await supabase
    .from("notifications")
    .update({ delivery_status: "sent", sent_at: nowIso })
    .in("id", dueIds)
    .eq("delivery_status", "scheduled")
    .select("id, user_id, title, message, link, type, category, metadata");

  const claimed = (claimedRows || []) as Array<{
    id: string;
    user_id: string;
    title: string;
    message: string;
    link: string | null;
    type: string;
    category: string;
    metadata?: Record<string, any>;
  }>;

  if (claimed.length === 0) {
    return { processed: 0, pushSent: 0, emailSent: 0 };
  }

  const userIds = Array.from(new Set(claimed.map((c) => c.user_id)));
  const { data: users } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, branch_code")
    .in("id", userIds)
    .returns<TargetUser[]>();
  const userMap = new Map((users || []).map((u) => [u.id, u]));

  const pushRows = claimed.filter((c) => c.metadata?.sendPush !== false);
  const emailRows = claimed.filter((c) => Boolean(c.metadata?.sendEmail));

  let pushSent = 0;
  let emailSent = 0;

  if (pushRows.length > 0 || emailRows.length > 0) {
    const pushStats = await deliverChannelsForRows(supabase, pushRows, userMap, {
      sendPush: true,
      sendEmail: false,
    });
    pushSent += pushStats.pushSent;

    if (emailRows.length > 0) {
      const emailStats = await deliverChannelsForRows(supabase, emailRows, userMap, {
        sendPush: false,
        sendEmail: true,
      });
      emailSent += emailStats.emailSent;
    }
  } else {
    await deliverChannelsForRows(supabase, claimed, userMap, {
      sendPush: false,
      sendEmail: false,
    });
  }

  return {
    processed: claimed.length,
    pushSent,
    emailSent,
  };
}
