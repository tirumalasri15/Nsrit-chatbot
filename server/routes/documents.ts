import { Router } from "express";
import crypto from "crypto";
import {
  CIRCULARS_BUCKET,
  ensureStorageBuckets,
  getSupabaseAdmin,
  requireAuth,
  type AuthenticatedRequest,
} from "../supabaseAdmin.js";
import { parseKnowledgeUpload, sanitizeFileName } from "../uploadMiddleware.js";
import { extractTextFromFile } from "../documentExtractor.js";
import { invalidateChatKnowledgeCache } from "../chatContext.js";

export function createDocumentsRouter(): Router {
  const router = Router();

  // Upload a circular/reference file (PDF, image, TXT, DOCX), extract text, and store in documents_text
  router.post(
    "/upload",
    requireAuth(["coe", "staff"]),
    parseKnowledgeUpload("file"),
    async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const profile = authReq.userProfile!;
      const supabase = getSupabaseAdmin()!;

      if (!req.file) {
        return res.status(400).json({ error: "Document file is required (PDF, JPG, PNG, TXT, or DOCX)." });
      }

      const title =
        typeof req.body?.title === "string" && req.body.title.trim()
          ? req.body.title.trim()
          : req.file.originalname;
      const category =
        typeof req.body?.category === "string" && req.body.category.trim()
          ? req.body.category.trim()
          : "Examination Document";

      const targetRole =
        profile.role === "coe" && ["all", "student", "staff", "coe"].includes(req.body?.target_role)
          ? req.body.target_role
          : "all";
      const departmentCode =
        typeof req.body?.department_code === "string" && req.body.department_code.trim()
          ? req.body.department_code.trim().toUpperCase()
          : null;

      try {
        await ensureStorageBuckets(supabase);
        const docId = crypto.randomUUID();
        const cleanName = sanitizeFileName(req.file.originalname);
        const filePath = `documents/${docId}/${Date.now()}_${cleanName}`;

        const { error: uploadErr } = await supabase.storage
          .from(CIRCULARS_BUCKET)
          .upload(filePath, req.file.buffer, {
            contentType: req.file.mimetype,
            upsert: false,
          });

        if (uploadErr) {
          return res.status(500).json({ error: `Storage upload failed: ${uploadErr.message}` });
        }

        const extractedText = await extractTextFromFile(
          req.file.buffer,
          req.file.mimetype,
          req.file.originalname
        );

        const basePayload = {
          id: docId,
          title,
          category,
          file_path: filePath,
          content: extractedText,
          uploaded_by: profile.id,
        };

        let insertRes = await supabase
          .from("documents_text")
          .insert({
            ...basePayload,
            target_role: targetRole,
            department_code: departmentCode,
          })
          .select("*")
          .single();

        if (insertRes.error) {
          insertRes = await supabase
            .from("documents_text")
            .insert(basePayload)
            .select("*")
            .single();
        }

        if (insertRes.error || !insertRes.data) {
          return res.status(500).json({
            error:
              insertRes.error?.message ||
              "File stored in Supabase Storage, but failed saving extracted text to documents_text.",
          });
        }

        await supabase.from("audit_log").insert({
          actor_id: profile.id,
          actor_name: profile.full_name,
          action: "Knowledge Document Uploaded",
          target_id: docId,
          metadata: { title, category, filePath, charsExtracted: extractedText.length },
        });

        invalidateChatKnowledgeCache();

        return res.status(201).json({
          document: insertRes.data,
          extractedCharacters: extractedText.length,
        });
      } catch (err: any) {
        return res.status(500).json({ error: err?.message || "Failed uploading document." });
      }
    }
  );

  return router;
}
