import { Router } from "express";
import crypto from "crypto";
import {
  CIRCULARS_BUCKET,
  ensureStorageBuckets,
  getSupabaseAdmin,
  requireAuth,
  type AuthenticatedRequest,
  type ProfileRow,
} from "../supabaseAdmin.js";
import { parseKnowledgeUpload, sanitizeFileName } from "../uploadMiddleware.js";
import { dispatchNotifications } from "../notifications.js";
import { extractTextFromFile } from "../documentExtractor.js";
import { invalidateChatKnowledgeCache } from "../chatContext.js";

function isUserEligibleForCircular(circular: any, profile: ProfileRow): boolean {
  if (profile.role === "coe") return true;
  if (circular.status !== "published") return false;

  const now = Date.now();
  if (circular.publication_date && new Date(circular.publication_date).getTime() > now) {
    return false;
  }
  if (circular.expiry_date && new Date(circular.expiry_date).getTime() <= now) {
    return false;
  }
  if (circular.target_role && circular.target_role !== "all" && circular.target_role !== profile.role) {
    return false;
  }
  if (circular.department_code && profile.branch_code && circular.department_code !== profile.branch_code) {
    return false;
  }
  if (
    Array.isArray(circular.target_user_ids) &&
    circular.target_user_ids.length > 0 &&
    !circular.target_user_ids.includes(profile.id)
  ) {
    return false;
  }
  return true;
}

function formatCircularDbError(err: any, fallback: string): string {
  const msg = String(err?.message || "");
  if (
    msg.includes("does not exist") ||
    msg.includes("Could not find the") ||
    err?.code === "42703" ||
    err?.code === "42P01" ||
    err?.code === "PGRST204"
  ) {
    return "Database schema upgrade required: apply supabase/migrations/20261221000000_portal_features.sql in Supabase SQL Editor.";
  }
  return msg || fallback;
}

export function createCircularsRouter(): Router {
  const router = Router();

  // List circulars authorized for the signed-in user
  router.get("/", requireAuth(), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;

    try {
      let query = supabase
        .from("announcements")
        .select("*")
        .order("pinned", { ascending: false })
        .order("publication_date", { ascending: false })
        .order("created_at", { ascending: false });

      if (profile.role !== "coe") {
        query = query.eq("status", "published");
      }

      const { data: rows, error } = await query;
      if (error) {
        return res.status(500).json({ error: formatCircularDbError(error, "Failed to load circulars.") });
      }

      const visible = (rows || []).filter((c) => isUserEligibleForCircular(c, profile));
      const ids = visible.map((c) => c.id);

      let myReadSet = new Set<string>();
      const readCountMap = new Map<string, number>();

      if (ids.length > 0) {
        const { data: myReads } = await supabase
          .from("circular_reads")
          .select("circular_id")
          .eq("user_id", profile.id)
          .in("circular_id", ids);
        myReadSet = new Set((myReads || []).map((r: any) => r.circular_id));

        if (profile.role === "coe") {
          const { data: allReads } = await supabase
            .from("circular_reads")
            .select("circular_id")
            .in("circular_id", ids);
          for (const r of allReads || []) {
            readCountMap.set(r.circular_id, (readCountMap.get(r.circular_id) || 0) + 1);
          }
        }
      }

      const enriched = visible.map((c) => ({
        ...c,
        isRead: myReadSet.has(c.id),
        readCount: profile.role === "coe" ? readCountMap.get(c.id) || 0 : undefined,
      }));

      return res.json({ circulars: enriched });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Failed to load circulars." });
    }
  });

  // Create & optionally publish a circular with attachment (COE ONLY)
  router.post("/", requireAuth(["coe"]), parseKnowledgeUpload("attachment"), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;

    const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
    const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
    const refNumber = typeof req.body?.ref_number === "string" ? req.body.ref_number.trim() : null;
    const category = typeof req.body?.category === "string" && req.body.category.trim()
      ? req.body.category.trim()
      : "General Circular";
    const targetRole = ["all", "student", "staff", "coe"].includes(req.body?.target_role)
      ? req.body.target_role
      : "all";
    const departmentCode = typeof req.body?.department_code === "string" && req.body.department_code.trim()
      ? req.body.department_code.trim().toUpperCase()
      : null;
    const priority = ["normal", "important", "urgent"].includes(req.body?.priority)
      ? req.body.priority
      : "normal";
    const status = ["draft", "published", "archived"].includes(req.body?.status)
      ? req.body.status
      : "published";
    const pinned = req.body?.pinned === true || req.body?.pinned === "true";
    const publicationDate = req.body?.publication_date
      ? new Date(req.body.publication_date).toISOString()
      : new Date().toISOString();
    const expiryDate = req.body?.expiry_date
      ? new Date(req.body.expiry_date).toISOString()
      : null;

    let targetUserIds: string[] | null = null;
    if (req.body?.target_user_ids) {
      try {
        const parsed = typeof req.body.target_user_ids === "string"
          ? JSON.parse(req.body.target_user_ids)
          : req.body.target_user_ids;
        if (Array.isArray(parsed) && parsed.length > 0) {
          targetUserIds = parsed.filter((x) => typeof x === "string" && x.trim().length > 0);
        }
      } catch {
        return res.status(400).json({ error: "Invalid target_user_ids format." });
      }
    }

    if (!title || !body) {
      return res.status(400).json({ error: "Circular title and description are required." });
    }

    try {
      await ensureStorageBuckets(supabase);
      const circularId = crypto.randomUUID();
      let attachmentPath: string | null = null;
      let attachmentName: string | null = null;
      let attachmentMime: string | null = null;
      let attachmentSize: number | null = null;

      if (req.file) {
        const cleanName = sanitizeFileName(req.file.originalname);
        const storagePath = `circulars/${circularId}/${Date.now()}_${cleanName}`;
        const { error: uploadErr } = await supabase.storage
          .from(CIRCULARS_BUCKET)
          .upload(storagePath, req.file.buffer, {
            contentType: req.file.mimetype,
            upsert: false,
          });
        if (uploadErr) {
          return res.status(500).json({ error: `Failed to upload circular file: ${uploadErr.message}` });
        }
        attachmentPath = storagePath;
        attachmentName = req.file.originalname;
        attachmentMime = req.file.mimetype;
        attachmentSize = req.file.size;
      }

      const { data: created, error: insertErr } = await supabase
        .from("announcements")
        .insert({
          id: circularId,
          title,
          body,
          ref_number: refNumber || null,
          category,
          branch_code: departmentCode,
          department_code: departmentCode,
          target_role: targetRole,
          target_user_ids: targetUserIds,
          publication_date: publicationDate,
          expiry_date: expiryDate,
          attachment_path: attachmentPath,
          attachment_name: attachmentName,
          attachment_mime: attachmentMime,
          attachment_size: attachmentSize,
          priority,
          status,
          pinned,
          created_by: profile.id,
          metadata: {
            issuedBy: profile.full_name,
          },
        })
        .select("*")
        .single();

      if (insertErr || !created) {
        return res.status(400).json({ error: formatCircularDbError(insertErr, "Failed to save circular.") });
      }

      if (req.file && attachmentPath) {
        const extracted = await extractTextFromFile(
          req.file.buffer,
          req.file.mimetype,
          req.file.originalname
        );
        const docPayload = {
          title,
          category,
          file_path: attachmentPath,
          content: extracted,
          uploaded_by: profile.id,
        };
        const { error: docErr } = await supabase.from("documents_text").insert({
          ...docPayload,
          target_role: targetRole,
          department_code: departmentCode,
        });
        if (docErr) {
          await supabase.from("documents_text").insert(docPayload).then(() => {}, () => {});
        }
      }

      invalidateChatKnowledgeCache();

      await supabase.from("audit_log").insert({
        actor_id: profile.id,
        actor_name: profile.full_name,
        action: status === "published" ? "Circular Published" : "Circular Created",
        target_id: created.id,
        metadata: { title, refNumber, targetRole, departmentCode, status },
      });

      let notificationSummary = null;
      if (status === "published") {
        notificationSummary = await dispatchNotifications(supabase, {
          title: `New Circular: ${title}`,
          message: body.length > 180 ? `${body.slice(0, 177)}...` : body,
          link: targetRole === "staff" ? "/staff" : "/student",
          type: priority === "urgent" ? "danger" : priority === "important" ? "warning" : "info",
          category: "circular",
          referenceType: "circular",
          referenceId: created.id,
          createdBy: profile.id,
          audience:
            targetUserIds && targetUserIds.length > 0
              ? { type: "users", userIds: targetUserIds }
              : {
                  type: targetRole === "all" ? "all" : "role",
                  role: targetRole === "all" ? undefined : targetRole,
                  branchCode: departmentCode,
                },
          scheduledFor: publicationDate,
          dedupeKeyPrefix: `circular:${created.id}:published`,
          sendPush: true,
          sendEmail: priority !== "normal",
        });
      }

      return res.status(201).json({
        circular: created,
        notificationSummary,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Failed to create circular." });
    }
  });

  // Update, publish, or archive/withdraw circular (COE ONLY)
  router.patch("/:id", requireAuth(["coe"]), parseKnowledgeUpload("attachment"), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;
    const { id } = req.params;

    try {
      const { data: existing, error: fetchErr } = await supabase
        .from("announcements")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (fetchErr || !existing) {
        return res.status(404).json({ error: "Circular not found." });
      }

      const updates: Record<string, any> = {};
      if (typeof req.body?.title === "string" && req.body.title.trim()) {
        updates.title = req.body.title.trim();
      }
      if (typeof req.body?.body === "string" && req.body.body.trim()) {
        updates.body = req.body.body.trim();
      }
      if (typeof req.body?.ref_number === "string") {
        updates.ref_number = req.body.ref_number.trim() || null;
      }
      if (typeof req.body?.category === "string" && req.body.category.trim()) {
        updates.category = req.body.category.trim();
      }
      if (["all", "student", "staff", "coe"].includes(req.body?.target_role)) {
        updates.target_role = req.body.target_role;
      }
      if (req.body?.department_code !== undefined) {
        const dept = typeof req.body.department_code === "string" ? req.body.department_code.trim().toUpperCase() : "";
        updates.department_code = dept || null;
        updates.branch_code = dept || null;
      }
      if (["normal", "important", "urgent"].includes(req.body?.priority)) {
        updates.priority = req.body.priority;
      }
      if (["draft", "published", "archived"].includes(req.body?.status)) {
        updates.status = req.body.status;
      }
      if (req.body?.pinned !== undefined) {
        updates.pinned = req.body.pinned === true || req.body.pinned === "true";
      }
      if (req.body?.expiry_date !== undefined) {
        updates.expiry_date = req.body.expiry_date ? new Date(req.body.expiry_date).toISOString() : null;
      }

      if (req.file) {
        await ensureStorageBuckets(supabase);
        const cleanName = sanitizeFileName(req.file.originalname);
        const storagePath = `circulars/${id}/${Date.now()}_${cleanName}`;
        const { error: uploadErr } = await supabase.storage
          .from(CIRCULARS_BUCKET)
          .upload(storagePath, req.file.buffer, { contentType: req.file.mimetype });
        if (uploadErr) {
          return res.status(500).json({ error: `Failed to upload circular attachment: ${uploadErr.message}` });
        }
        updates.attachment_path = storagePath;
        updates.attachment_name = req.file.originalname;
        updates.attachment_mime = req.file.mimetype;
        updates.attachment_size = req.file.size;
      }

      const { data: updated, error: updateErr } = await supabase
        .from("announcements")
        .update(updates)
        .eq("id", id)
        .select("*")
        .single();

      if (updateErr || !updated) {
        return res.status(400).json({ error: updateErr?.message || "Failed to update circular." });
      }

      if (req.file && updates.attachment_path) {
        const extracted = await extractTextFromFile(
          req.file.buffer,
          req.file.mimetype,
          req.file.originalname
        );
        const docPayload = {
          title: updated.title,
          category: updated.category || "General Circular",
          file_path: updates.attachment_path,
          content: extracted,
          uploaded_by: profile.id,
        };
        const { error: docErr } = await supabase.from("documents_text").insert({
          ...docPayload,
          target_role: updated.target_role || "all",
          department_code: updated.department_code || null,
        });
        if (docErr) {
          await supabase.from("documents_text").insert(docPayload).then(() => {}, () => {});
        }
      }

      invalidateChatKnowledgeCache();

      await supabase.from("audit_log").insert({
        actor_id: profile.id,
        actor_name: profile.full_name,
        action:
          updated.status === "archived"
            ? "Circular Withdrawn"
            : existing.status !== "published" && updated.status === "published"
            ? "Circular Published"
            : "Circular Updated",
        target_id: updated.id,
        metadata: { status: updated.status },
      });

      let notificationSummary = null;
      if (existing.status !== "published" && updated.status === "published") {
        notificationSummary = await dispatchNotifications(supabase, {
          title: `New Circular: ${updated.title}`,
          message:
            updated.body.length > 180 ? `${updated.body.slice(0, 177)}...` : updated.body,
          link: updated.target_role === "staff" ? "/staff" : "/student",
          type:
            updated.priority === "urgent"
              ? "danger"
              : updated.priority === "important"
              ? "warning"
              : "info",
          category: "circular",
          referenceType: "circular",
          referenceId: updated.id,
          createdBy: profile.id,
          audience:
            Array.isArray(updated.target_user_ids) && updated.target_user_ids.length > 0
              ? { type: "users", userIds: updated.target_user_ids }
              : {
                  type: updated.target_role === "all" ? "all" : "role",
                  role: updated.target_role === "all" ? undefined : updated.target_role,
                  branchCode: updated.department_code || null,
                },
          dedupeKeyPrefix: `circular:${updated.id}:published`,
          sendPush: true,
          sendEmail: updated.priority !== "normal",
        });
      }

      return res.json({ circular: updated, notificationSummary });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Failed to update circular." });
    }
  });

  // Record circular read by current user
  router.post("/:id/read", requireAuth(), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;
    const { id } = req.params;

    const { data: circular } = await supabase
      .from("announcements")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!circular || !isUserEligibleForCircular(circular, profile)) {
      return res.status(403).json({ error: "Circular is not accessible." });
    }

    const { error } = await supabase
      .from("circular_reads")
      .upsert(
        {
          circular_id: id,
          user_id: profile.id,
          read_at: new Date().toISOString(),
        },
        { onConflict: "circular_id,user_id" }
      );

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.json({ ok: true });
  });

  // View read receipts for a circular (COE ONLY)
  router.get("/:id/readers", requireAuth(["coe"]), async (req, res) => {
    const supabase = getSupabaseAdmin()!;
    const { id } = req.params;

    const { data, error } = await supabase
      .from("circular_reads")
      .select("user_id, read_at, profiles(full_name, role, roll_number, branch_code, email)")
      .eq("circular_id", id)
      .order("read_at", { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.json({ readers: data || [] });
  });

  // Generate private short-lived signed URL for circular PDF (authorization checked!)
  router.get("/:id/attachment", requireAuth(), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;
    const { id } = req.params;

    const { data: circular } = await supabase
      .from("announcements")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!circular) {
      return res.status(404).json({ error: "Circular not found." });
    }
    if (!isUserEligibleForCircular(circular, profile)) {
      return res.status(403).json({ error: "You do not have permission to access this circular." });
    }
    if (!circular.attachment_path) {
      return res.status(404).json({ error: "No attachment exists for this circular." });
    }

    const { data: signed, error: signErr } = await supabase.storage
      .from(CIRCULARS_BUCKET)
      .createSignedUrl(circular.attachment_path, 300, {
        download: req.query.download === "1" ? circular.attachment_name || "circular.pdf" : false,
      });

    if (signErr || !signed?.signedUrl) {
      return res.status(500).json({ error: signErr?.message || "Could not sign attachment URL." });
    }

    return res.json({
      signedUrl: signed.signedUrl,
      fileName: circular.attachment_name,
      mimeType: circular.attachment_mime,
    });
  });

  // Delete a circular and its private attachment (COE ONLY)
  router.delete("/:id", requireAuth(["coe"]), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;
    const { id } = req.params;

    try {
      const { data: existing, error: findErr } = await supabase
        .from("announcements")
        .select("id, title, attachment_path")
        .eq("id", id)
        .maybeSingle();

      if (findErr) {
        return res.status(500).json({ error: formatCircularDbError(findErr, "Failed to look up circular.") });
      }
      if (!existing) {
        return res.status(404).json({ error: "Circular not found." });
      }

      if (existing.attachment_path) {
        await supabase.storage.from(CIRCULARS_BUCKET).remove([existing.attachment_path]).catch(() => {});
        await supabase.from("documents_text").delete().eq("file_path", existing.attachment_path).then(() => {}, () => {});
      }

      const { error: deleteErr } = await supabase.from("announcements").delete().eq("id", id);
      if (deleteErr) {
        return res.status(500).json({ error: formatCircularDbError(deleteErr, "Failed to delete circular.") });
      }

      invalidateChatKnowledgeCache();

      await supabase.from("audit_log").insert({
        actor_id: profile.id,
        actor_name: profile.full_name,
        action: "Circular Deleted",
        target_id: id,
        metadata: { title: existing.title, role: "coe" },
      });

      return res.json({ ok: true, id });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Failed to delete circular." });
    }
  });

  return router;
}
