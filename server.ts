import express, { type NextFunction, type Request, type Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { NSRIT_NOTICES, NSRIT_SERVICES } from "./src/data/servicesData";
import { UPLOADED_STUDENTS } from "./src/data/uploadedStudents";
import {
  buildStudentSummaryStats,
  formatFullCircularsText,
  formatCompactStudentsTable,
  answerQueryDeterministically,
} from "./src/utils/emsKnowledge";
import type { NoticeItem, StudentProfile } from "./src/types";

// Load .env.local first (matching README), then fall back to .env
dotenv.config({ path: ".env.local" });
dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

type AppRole = "student" | "staff" | "coe";

interface ProfileRow {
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

interface AuthenticatedRequest extends Request {
  authUser?: User;
  userProfile?: ProfileRow;
}

let cachedSupabaseAdmin: SupabaseClient | null = null;

function getSupabaseAdmin(): SupabaseClient | null {
  if (cachedSupabaseAdmin) return cachedSupabaseAdmin;
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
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

function requireAuth(allowedRoles?: AppRole[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({ error: "Authentication service is not configured." });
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

// In-memory rate limiter for /api/auth/resolve (10 requests/min per IP)
const RESOLVE_WINDOW_MS = 60_000;
const RESOLVE_MAX_REQUESTS = 10;
const resolveRateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkResolveRateLimit(ip: string): boolean {
  const now = Date.now();
  if (resolveRateBuckets.size > 1000) {
    for (const [key, bucket] of resolveRateBuckets.entries()) {
      if (now >= bucket.resetAt) resolveRateBuckets.delete(key);
    }
  }

  const existing = resolveRateBuckets.get(ip);
  if (!existing || now >= existing.resetAt) {
    resolveRateBuckets.set(ip, { count: 1, resetAt: now + RESOLVE_WINDOW_MS });
    return true;
  }

  if (existing.count >= RESOLVE_MAX_REQUESTS) {
    return false;
  }

  existing.count += 1;
  return true;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "NSRIT Examination Management System (EMS)",
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      timestamp: new Date().toISOString(),
    });
  });

  // Current authenticated user's profile
  app.get("/api/auth/me", requireAuth(), (req, res) => {
    const authReq = req as AuthenticatedRequest;
    res.json({ profile: authReq.userProfile });
  });

  // Student self-registration validated against student_roster
  app.post("/api/auth/register-student", async (req, res) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.status(503).json({ error: "Authentication service is not configured." });
    }

    const rawRoll = typeof req.body?.roll_number === "string" ? req.body.roll_number.trim().toUpperCase() : "";
    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const rawFullName = typeof req.body?.full_name === "string" ? req.body.full_name.trim() : "";

    if (!rawRoll) {
      return res.status(400).json({ error: "roll_number is required." });
    }
    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return res.status(400).json({ error: "A valid email address is required." });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters long." });
    }

    try {
      const { data: rosterStudent, error: rosterErr } = await supabase
        .from("student_roster")
        .select("roll_number, full_name, branch_code, status")
        .eq("roll_number", rawRoll)
        .maybeSingle<{ roll_number: string; full_name: string; branch_code: string | null; status: string }>();

      if (rosterErr) {
        return res.status(500).json({ error: "Failed to verify student roster." });
      }
      if (!rosterStudent) {
        return res.status(404).json({ error: "Roll number not found in student roster." });
      }

      const { data: existingProfile, error: existingErr } = await supabase
        .from("profiles")
        .select("id")
        .eq("roll_number", rawRoll)
        .maybeSingle<{ id: string }>();

      if (existingErr) {
        return res.status(500).json({ error: "Failed to check existing registrations." });
      }
      if (existingProfile) {
        return res.status(409).json({ error: "This roll number is already registered." });
      }

      const resolvedName = rawFullName || rosterStudent.full_name;
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email: rawEmail,
        password,
        email_confirm: true,
        user_metadata: {
          role: "student",
          roll_number: rawRoll,
          full_name: resolvedName,
        },
      });

      if (createErr || !created?.user) {
        const statusCode = createErr?.message?.toLowerCase().includes("already") ? 409 : 400;
        return res.status(statusCode).json({ error: createErr?.message || "Failed to create student account." });
      }

      const { data: savedProfile, error: profileSaveErr } = await supabase
        .from("profiles")
        .upsert(
          {
            id: created.user.id,
            full_name: resolvedName,
            email: rawEmail,
            role: "student",
            roll_number: rawRoll,
            branch_code: rosterStudent.branch_code,
            active: true,
          },
          { onConflict: "id" }
        )
        .select("id, full_name, email, role, roll_number, branch_code, active, created_at")
        .single();

      if (profileSaveErr) {
        return res.status(500).json({ error: "Account created, but failed to finalize student profile." });
      }

      return res.status(201).json({ profile: savedProfile });
    } catch {
      return res.status(500).json({ error: "Student registration failed." });
    }
  });

  // Resolve roll number -> email (or return input as email), rate limited 10/min per IP
  app.post("/api/auth/resolve", async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    if (!checkResolveRateLimit(clientIp)) {
      return res.status(429).json({ error: "Rate limit exceeded. Try again in 1 minute." });
    }

    const identifier = typeof req.body?.identifier === "string" ? req.body.identifier.trim() : "";
    if (!identifier) {
      return res.status(400).json({ error: "identifier is required." });
    }

    if (identifier.includes("@")) {
      return res.json({ email: identifier.toLowerCase() });
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.json({ email: identifier });
    }

    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("email")
        .eq("roll_number", identifier.toUpperCase())
        .maybeSingle<{ email: string | null }>();

      if (profile?.email) {
        return res.json({ email: profile.email });
      }
      return res.json({ email: identifier });
    } catch {
      return res.json({ email: identifier });
    }
  });

  // Role-gated test routes
  app.get("/api/student/ping", requireAuth(["student"]), (req, res) => {
    const authReq = req as AuthenticatedRequest;
    res.json({ ok: true, role: authReq.userProfile?.role, userId: authReq.userProfile?.id });
  });

  app.get("/api/staff/ping", requireAuth(["staff"]), (req, res) => {
    const authReq = req as AuthenticatedRequest;
    res.json({ ok: true, role: authReq.userProfile?.role, userId: authReq.userProfile?.id });
  });

  app.get("/api/coe/ping", requireAuth(["coe"]), (req, res) => {
    const authReq = req as AuthenticatedRequest;
    res.json({ ok: true, role: authReq.userProfile?.role, userId: authReq.userProfile?.id });
  });

  // Server-side Gemini API proxy for EMS Assistant
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history, studentContext, notices, students } = req.body;

      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required." });
      }

      // Merge client-supplied notices & students with server canonical records
      const noticeMap = new Map<string, NoticeItem>();
      for (const n of NSRIT_NOTICES) {
        noticeMap.set(n.id || n.title, n);
      }
      if (Array.isArray(notices)) {
        for (const n of notices) {
          if (n && n.title) noticeMap.set(n.id || n.title, n);
        }
      }
      const activeNotices = Array.from(noticeMap.values());

      const studentMap = new Map<string, StudentProfile>();
      for (const s of UPLOADED_STUDENTS) {
        studentMap.set(s.rollNumber.toUpperCase(), s);
      }
      if (Array.isArray(students)) {
        for (const s of students) {
          if (s && s.rollNumber) studentMap.set(s.rollNumber.toUpperCase(), s);
        }
      }
      const allStudents = Array.from(studentMap.values());

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        console.warn("[/api/chat] GEMINI_API_KEY is missing; returning deterministic fallback.");
        return res.json({
          reply: answerQueryDeterministically(
            message,
            activeNotices,
            allStudents,
            studentContext,
            studentContext?.requests || []
          ),
          source: "fallback",
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const formattedNoticesText = formatFullCircularsText(activeNotices);
      const summaryStats = buildStudentSummaryStats(allStudents);

      // Include full student master table only when the query or recent history references students
      const combinedQueryText = `${message} ${
        Array.isArray(history) ? history.slice(-2).map((h: any) => h?.text || "").join(" ") : ""
      }`.toLowerCase();
      const needsStudentRoster =
        /\b\d{2}[a-z0-9]{4}\d{2}[a-z0-9]{2}\b/i.test(combinedQueryText) ||
        /\b(student|students|cgpa|gpa|topper|rank|branch|cse|ece|eee|csm|csd|ce|me|honors|minors|roll|phone|email|list|find|search|who|average|count|highest|lowest)\b/.test(
          combinedQueryText
        );
      const compactStudentsTable = needsStudentRoster
        ? formatCompactStudentsTable(allStudents)
        : "(Omitted for non-student query; branch summary stats provided above.)";

      // Construct system instruction with full Circulars + Student Database context
      const servicesGuideText = NSRIT_SERVICES.map(
        (s) =>
          `- ${s.name} (${s.code}): ₹${s.fee}, ${s.estimatedTime}. Docs: ${s.requiredDocuments.slice(0, 3).join(", ")}.`
      ).join("\n");

      const systemInstruction = `You are the "EMS Assistant" for the Examination Cell at NSRIT, Visakhapatnam.

RESPONSE STYLE (STRICT):
- Answer directly in **3 to 5 short bullet points** (under **90 words** total unless the user asks for full details).
- Always finish your sentences and bullets completely — never cut off mid-thought.
- Show ONLY the essential facts: exact dates, fees, roll no, CGPA, or required documents.
- Format using ONLY: \`### Heading\`, \`- \` bullets, \`**bold**\` key values, and \`\\\`code\\\`\` IDs.
- NEVER output Markdown tables (\`| ... |\`), intro/outro filler, or boilerplate ("Copy To", "Office of the Controller of Examinations").
- For lists, show at most 5 items (1 short line each) plus total count if more exist.

LOGGED-IN STUDENT CONTEXT:
${
  studentContext
    ? `Student: ${studentContext.name || "N/A"} (${studentContext.rollNumber || "N/A"}, ${studentContext.branch || "N/A"}, ${studentContext.year || "N/A"}, ${studentContext.regulation || "N/A"})
Requests: ${
        studentContext.requests && studentContext.requests.length > 0
          ? JSON.stringify(studentContext.requests)
          : "None"
      }`
    : "Guest / Public Query"
}

OFFICIAL CIRCULARS (${activeNotices.length} Total):
${formattedNoticesText}

STUDENT STATS (${summaryStats.total} Total • Avg CGPA ${summaryStats.avgCgpa} • ${summaryStats.male}M / ${summaryStats.female}F):
${summaryStats.branches
  .map(
    (b) =>
      `- ${b.branchCode}: ${b.count} (${b.male}M/${b.female}F), Avg ${b.avgCgpa}, Top: ${b.topper?.name} (${b.topper?.rollNumber}, ${b.maxCgpa})`
  )
  .join("\n")}
Top 10 Overall:
${summaryStats.overallToppers
  .map((t, i) => `${i + 1}. ${t.name} (${t.rollNumber}, ${t.branchCode}) ${t.cgpa.toFixed(2)}`)
  .join("\n")}

STUDENT MASTER RECORDS (ROLL_NO|NAME|BRANCH|YEAR|BATCH|GENDER|CGPA|EMAIL|PHONE|STATUS):
${compactStudentsTable}

CERTIFICATE & SERVICE CATALOG:
${servicesGuideText}

RULES:
1. Use ONLY verified facts from the circulars, student records, and service catalog above.
2. Never invent roll numbers, dates, fees, or statuses. If not found, reply in 1 line and direct to Room 104 (examcell@nsrit.edu.in).`;

      // Build conversation history contents
      const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];

      if (Array.isArray(history)) {
        for (const item of history.slice(-6)) {
          if (item && item.role && item.text) {
            contents.push({
              role: item.role === "assistant" || item.role === "model" ? "model" : "user",
              parts: [{ text: item.text }],
            });
          }
        }
      }

      contents.push({
        role: "user",
        parts: [{ text: message }],
      });

      const candidateModels = [
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite-preview",
        "gemini-3.1-flash-lite",
      ];

      let replyText = "";
      let usedModel = "";
      let lastError: any = null;

      for (const modelName of candidateModels) {
        try {
          const timeoutMs = 20000;
          const response = await Promise.race([
            ai.models.generateContent({
              model: modelName,
              contents,
              config: {
                systemInstruction,
                temperature: 0.1,
                maxOutputTokens: 1024,
              },
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error(`Timeout after ${timeoutMs}ms`)), timeoutMs)
            ),
          ]);
          const finishReason = response.candidates?.[0]?.finishReason;
          if (response.text && finishReason !== "MAX_TOKENS") {
            replyText = response.text.trim();
            usedModel = modelName;
            break;
          }
          console.warn(`Model ${modelName} returned incomplete output (finishReason=${finishReason}), trying fallback.`);
        } catch (err: any) {
          console.warn(`Model ${modelName} call failed, trying fallback:`, err.message || err);
          lastError = err;
        }
      }

      if (!replyText) {
        console.warn("AI models unreachable or empty, generating deterministic database response.");
        replyText = answerQueryDeterministically(
          message,
          activeNotices,
          allStudents,
          studentContext,
          studentContext?.requests || []
        );
        return res.json({ reply: replyText, source: "fallback" });
      }

      return res.json({ reply: replyText, source: "gemini", model: usedModel });
    } catch (err: any) {
      console.warn("Gemini API Error caught, using deterministic database response:", err.message || err);
      const fallbackReply = answerQueryDeterministically(
        req.body?.message || "",
        Array.isArray(req.body?.notices) && req.body.notices.length > 0 ? req.body.notices : NSRIT_NOTICES,
        Array.isArray(req.body?.students) && req.body.students.length > 0 ? req.body.students : UPLOADED_STUDENTS,
        req.body?.studentContext,
        req.body?.studentContext?.requests || []
      );
      return res.json({ reply: fallbackReply });
    }
  });

  // Vite middleware for development vs static serve for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    const aiReady = Boolean(process.env.GEMINI_API_KEY?.trim());
    console.log(`NSRIT EMS Server running on http://0.0.0.0:${PORT} (aiConfigured=${aiReady})`);
  });
}

startServer();
