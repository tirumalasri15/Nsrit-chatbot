import type { NextFunction, Request, Response } from "express";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

export type AppRole = "student" | "staff" | "coe";

export interface ProfileRow {
  id: string;
  full_name: string;
  email: string | null;
  role: AppRole;
  roll_number: string | null;
  branch_code: string | null;
  phone: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: User;
  userProfile?: ProfileRow;
}

export const DOCUMENTS_BUCKET = "ems-documents";
export const CIRCULARS_BUCKET = "ems-circulars";

let cachedSupabaseAdmin: SupabaseClient | null = null;
let overrideSupabaseAdmin: SupabaseClient | null = null;
let ensuredBucketsPromise: Promise<void> | null = null;

export function setSupabaseAdminOverride(client: SupabaseClient | null) {
  overrideSupabaseAdmin = client;
}

export function getSupabaseAdmin(): SupabaseClient | null {
  if (overrideSupabaseAdmin) return overrideSupabaseAdmin;
  if (cachedSupabaseAdmin) return cachedSupabaseAdmin;
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceRoleKey) return null;

  cachedSupabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return cachedSupabaseAdmin;
}

const ALLOWED_DOC_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

/** Ensures private Supabase Storage buckets exist without throwing if already created. */
export async function ensureStorageBuckets(supabase: SupabaseClient): Promise<void> {
  if (!ensuredBucketsPromise) {
    ensuredBucketsPromise = (async () => {
      try {
        const { data: existing } = await supabase.storage.listBuckets();
        const names = new Set((existing || []).map((b) => b.name));

        if (!names.has(DOCUMENTS_BUCKET)) {
          await supabase.storage.createBucket(DOCUMENTS_BUCKET, {
            public: false,
            fileSizeLimit: 4 * 1024 * 1024,
            allowedMimeTypes: ["application/pdf", "image/jpeg", "image/png"],
          });
        }
        if (!names.has(CIRCULARS_BUCKET)) {
          await supabase.storage.createBucket(CIRCULARS_BUCKET, {
            public: false,
            fileSizeLimit: 4 * 1024 * 1024,
            allowedMimeTypes: ALLOWED_DOC_MIMES,
          });
        } else {
          await supabase.storage.updateBucket(CIRCULARS_BUCKET, {
            public: false,
            fileSizeLimit: 4 * 1024 * 1024,
            allowedMimeTypes: ALLOWED_DOC_MIMES,
          }).catch(() => {});
        }
      } catch (err) {
        ensuredBucketsPromise = null;
        console.warn("[storage] Unable to verify/create private buckets:", err);
      }
    })();
  }
  return ensuredBucketsPromise;
}

/** Resolves the caller's verified profile from an optional Authorization Bearer header, returning null for public requests. */
export async function resolveOptionalAuthProfile(req: Request): Promise<ProfileRow | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, roll_number, branch_code, phone, active, created_at, updated_at")
      .eq("id", data.user.id)
      .maybeSingle<ProfileRow>();

    if (!profile || !profile.active) return null;
    return profile;
  } catch {
    return null;
  }
}

/** Verifies Supabase JWT bearer token, loads user's profile, enforces active status and optional roles. */
export function requireAuth(allowedRoles?: AppRole[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({
        error: "Server authentication is not configured (missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY).",
      });
      return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) {
      res.status(401).json({ error: "Missing or invalid Authorization header." });
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401).json({ error: "Missing bearer token." });
      return;
    }

    try {
      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data?.user) {
        res.status(401).json({ error: "Invalid or expired session token." });
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, email, role, roll_number, branch_code, phone, active, created_at, updated_at")
        .eq("id", data.user.id)
        .maybeSingle<ProfileRow>();

      if (profileError) {
        res.status(500).json({ error: "Failed to verify user profile." });
        return;
      }

      if (!profile) {
        res.status(403).json({ error: "User profile not found." });
        return;
      }

      if (!profile.active) {
        res.status(403).json({ error: "Account is inactive." });
        return;
      }

      if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(profile.role)) {
        res.status(403).json({ error: "Forbidden: insufficient role permissions." });
        return;
      }

      const authReq = req as AuthenticatedRequest;
      authReq.authUser = data.user;
      authReq.userProfile = profile;
      next();
    } catch {
      res.status(500).json({ error: "Authentication check failed." });
    }
  };
}
