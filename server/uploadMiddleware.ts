import path from "path";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel serverless safe limit)

const STUDENT_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
]);
const STUDENT_EXTENSIONS = new Set(["pdf", "jpg", "jpeg", "png"]);

const STAFF_DOC_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const STAFF_DOC_EXTENSIONS = new Set(["pdf", "jpg", "jpeg", "png", "txt", "docx"]);

export function sanitizeFileName(fileName: string): string {
  const leaf = path.posix.basename(fileName.replace(/\\/g, "/"));
  const base = leaf
    .replace(/^\.+/, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return base || "document.pdf";
}

export function validateUploadedFile(
  file: Express.Multer.File,
  allowOfficeAndText = false
): string | null {
  if (!file) return "No file provided.";
  if (file.size <= 0) return "Uploaded file is empty.";
  if (file.size > MAX_UPLOAD_BYTES) {
    return "File exceeds the 4 MB limit.";
  }

  const ext = file.originalname.split(".").pop()?.toLowerCase() || "";
  const allowedExts = allowOfficeAndText ? STAFF_DOC_EXTENSIONS : STUDENT_EXTENSIONS;
  if (!allowedExts.has(ext)) {
    return allowOfficeAndText
      ? "Unsupported file extension. Only PDF, JPG, PNG, TXT, and DOCX files are allowed."
      : "Unsupported file extension. Only PDF, JPG, JPEG, and PNG files are allowed.";
  }

  const mime = (file.mimetype || "").toLowerCase();
  const allowedMimes = allowOfficeAndText ? STAFF_DOC_MIME_TYPES : STUDENT_MIME_TYPES;
  if (!allowedMimes.has(mime)) {
    return allowOfficeAndText
      ? "Unsupported MIME type. Only PDF, JPG, PNG, TXT, and DOCX documents are allowed."
      : "Unsupported MIME type. Only PDF, JPG, and PNG documents are allowed.";
  }

  return null;
}

function createMemoryUploader(allowOfficeAndText: boolean) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_UPLOAD_BYTES,
      files: 5,
    },
    fileFilter: (_req, file, cb) => {
      const ext = file.originalname.split(".").pop()?.toLowerCase() || "";
      const mime = (file.mimetype || "").toLowerCase();
      const allowedExts = allowOfficeAndText ? STAFF_DOC_EXTENSIONS : STUDENT_EXTENSIONS;
      const allowedMimes = allowOfficeAndText ? STAFF_DOC_MIME_TYPES : STUDENT_MIME_TYPES;
      if (!allowedExts.has(ext) || !allowedMimes.has(mime)) {
        cb(
          new Error(
            allowOfficeAndText
              ? "Only PDF, JPG, PNG, TXT, and DOCX files up to 4 MB are allowed."
              : "Only PDF, JPG, JPEG, and PNG files up to 4 MB are allowed."
          )
        );
        return;
      }
      cb(null, true);
    },
  });
}

const studentMemoryUpload = createMemoryUploader(false);
const staffKnowledgeUpload = createMemoryUploader(true);

export function parseSingleUpload(fieldName: string) {
  const handler = studentMemoryUpload.single(fieldName);
  return (req: Request, res: Response, next: NextFunction): void => {
    handler(req, res, (err: any) => {
      if (err) {
        res.status(400).json({ error: err.message || "File upload failed." });
        return;
      }
      next();
    });
  };
}

/** Upload parser for CoE/Staff circular & knowledge files (PDF, JPG, PNG, TXT, DOCX). */
export function parseKnowledgeUpload(fieldName: string) {
  const handler = staffKnowledgeUpload.single(fieldName);
  return (req: Request, res: Response, next: NextFunction): void => {
    handler(req, res, (err: any) => {
      if (err) {
        res.status(400).json({ error: err.message || "File upload failed." });
        return;
      }
      next();
    });
  };
}
