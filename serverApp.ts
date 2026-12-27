import express, { type Request, type Response } from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { NSRIT_NOTICES, NSRIT_SERVICES } from "./src/data/servicesData.js";
import { UPLOADED_STUDENTS } from "./src/data/uploadedStudents.js";
import {
  buildStudentSummaryStats,
  formatFullCircularsText,
  formatCompactStudentsTable,
  answerQueryDeterministically,
} from "./src/utils/emsKnowledge.js";
import {
  extractSourcesAndBody,
  normalizeLatexAndFormatting,
} from "./src/utils/chatFormatter.js";
import type { NoticeItem, StudentProfile } from "./src/types.js";
import {
  getSupabaseAdmin,
  requireAuth,
  resolveOptionalAuthProfile,
  type AppRole,
  type AuthenticatedRequest,
} from "./server/supabaseAdmin.js";
import { getVapidConfig, processScheduledNotifications } from "./server/notifications.js";
import { getEmailProvider } from "./server/emailProvider.js";
import { createCircularsRouter } from "./server/routes/circulars.js";
import { createNotificationsRouter } from "./server/routes/notifications.js";
import { createApplicationsRouter } from "./server/routes/applications.js";
import { createCertificatesAndServicesRouter } from "./server/routes/certificates.js";
import { createDocumentsRouter } from "./server/routes/documents.js";
import { createChatHistoryRouter, persistChatTurn } from "./server/routes/chatHistory.js";
import { loadScopedChatKnowledge } from "./server/chatContext.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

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

/** Creates the Express application with all /api endpoints (shared by standalone Node server and Vercel serverless). */
export function createApiApp(): express.Express {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "2mb" }));

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    const vapid = getVapidConfig();
    const email = getEmailProvider();
    res.json({
      status: "ok",
      service: "NSRIT Examination Management System (EMS)",
      authConfigured: Boolean(getSupabaseAdmin()),
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      pushConfigured: vapid.configured,
      emailProvider: email.name,
      emailConfigured: email.isConfigured,
      timestamp: new Date().toISOString(),
    });
  });

  // Vercel Cron trigger for scheduled notifications (secured via CRON_SECRET when set)
  app.get("/api/cron/notifications", async (req, res) => {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const authHeader = req.headers.authorization || "";
    const bearer = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";

    if (cronSecret && bearer !== cronSecret) {
      return res.status(401).json({ error: "Unauthorized cron invocation." });
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.status(503).json({ error: "Database service unavailable." });
    }

    const stats = await processScheduledNotifications(supabase);
    return res.json({ ok: true, ...stats });
  });

  // Feature API routers
  app.use("/api/circulars", createCircularsRouter());
  app.use("/api/documents", createDocumentsRouter());
  app.use("/api/notifications", createNotificationsRouter());
  app.use("/api/chat/conversations", createChatHistoryRouter());
  app.use("/api", createApplicationsRouter());
  app.use("/api", createCertificatesAndServicesRouter());

  // Current authenticated user's profile
  app.get("/api/auth/me", requireAuth(), (req, res) => {
    const authReq = req as AuthenticatedRequest;
    res.json({ profile: authReq.userProfile });
  });

  // Student self-registration validated against student_roster
  app.post("/api/auth/register-student", async (req, res) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.status(503).json({
        error: "Server authentication is not configured (missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY).",
      });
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

  // Server-side Gemini API proxy for EMS Assistant (role-safe Supabase notices & uploaded docs)
  app.post("/api/chat", async (req, res) => {
    try {
      // Strictly ignore any role, studentContext, userId, or notices sent by the browser.
      const rawMessage = req.body?.message;
      const rawHistory = req.body?.history;
      const requestedConversationId =
        typeof req.body?.conversationId === "string" && req.body.conversationId.trim()
          ? req.body.conversationId.trim()
          : null;
      const requestedEditMessageId =
        typeof req.body?.editMessageId === "string" && req.body.editMessageId.trim()
          ? req.body.editMessageId.trim()
          : null;

      if (!rawMessage || typeof rawMessage !== "string") {
        return res.status(400).json({ error: "Message is required." });
      }
      const message = rawMessage.trim();
      if (!message) {
        return res.status(400).json({ error: "Message is required." });
      }

      const history: Array<{ role: "user" | "assistant"; text: string }> = Array.isArray(rawHistory)
        ? rawHistory
            .filter(
              (item: any): item is { role: string; text: string } =>
                Boolean(item) &&
                (item.role === "user" || item.role === "assistant" || item.role === "model") &&
                typeof item.text === "string" &&
                item.text.trim().length > 0
            )
            .slice(-6)
            .map((item) => ({
              role: item.role === "user" ? "user" : "assistant",
              text: item.text.slice(0, 4000),
            }))
        : [];

      const supabase = getSupabaseAdmin();
      // Role and user id come strictly from the verified Bearer token profile (null = public).
      const authProfile = await resolveOptionalAuthProfile(req);
      const scopedKnowledge = await loadScopedChatKnowledge(supabase, authProfile, message);

      // Load student's own applications only when authenticated as a student
      let verifiedStudentContext: any = null;
      if (supabase && authProfile?.role === "student") {
        const { data: ownApps } = await supabase
          .from("applications")
          .select("id, service_code, status, certificate_number, remarks, created_at, updated_at")
          .eq("student_id", authProfile.id)
          .order("updated_at", { ascending: false })
          .limit(10);
        verifiedStudentContext = {
          name: authProfile.full_name,
          rollNumber: authProfile.roll_number || "N/A",
          branch: authProfile.branch_code || "N/A",
          requests: ownApps || [],
        };
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const todayReadable = new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      const servicesGuideText = NSRIT_SERVICES.map(
        (s) =>
          `- ${s.name} (${s.code}): ₹${s.fee}, ${s.estimatedTime}. Docs: ${s.requiredDocuments.slice(0, 3).join(", ")}.`
      ).join("\n");

      // Role safety: NEVER expose student personal data to public/unauthenticated chats
      let roleSpecificDataBlock = "";
      if (authProfile?.role === "student" && verifiedStudentContext) {
        roleSpecificDataBlock = `
AUTHENTICATED STUDENT CONTEXT:
Student: ${verifiedStudentContext.name} (${verifiedStudentContext.rollNumber}, Branch: ${verifiedStudentContext.branch})
Own Applications: ${
          verifiedStudentContext.requests.length > 0
            ? JSON.stringify(verifiedStudentContext.requests)
            : "None"
        }`;
      } else if (authProfile?.role === "staff" || authProfile?.role === "coe") {
        const summaryStats = buildStudentSummaryStats(UPLOADED_STUDENTS);
        const combinedQueryText = `${message} ${
          Array.isArray(history) ? history.slice(-2).map((h: any) => h?.text || "").join(" ") : ""
        }`.toLowerCase();
        const needsStudentRoster =
          /\b\d{2}[a-z0-9]{4}\d{2}[a-z0-9]{2}\b/i.test(combinedQueryText) ||
          /\b(student|students|cgpa|gpa|topper|rank|branch|cse|ece|eee|csm|csd|ce|me|honors|minors|roll|phone|email|list|find|search|who|average|count|highest|lowest)\b/.test(
            combinedQueryText
          );
        const compactStudentsTable = needsStudentRoster
          ? formatCompactStudentsTable(UPLOADED_STUDENTS)
          : "(Omitted for non-student query; branch summary stats provided above.)";

        roleSpecificDataBlock = `
AUTHENTICATED OFFICER CONTEXT:
Officer: ${authProfile.full_name} (${authProfile.role.toUpperCase()})

STUDENT STATS (${summaryStats.total} Total • Avg CGPA ${summaryStats.avgCgpa} • ${summaryStats.male}M / ${summaryStats.female}F):
${summaryStats.branches
  .map(
    (b) =>
      `- ${b.branchCode}: ${b.count} (${b.male}M/${b.female}F), Avg ${b.avgCgpa}, Top: ${b.topper?.name} (${b.topper?.rollNumber}, ${b.maxCgpa})`
  )
  .join("\n")}

STUDENT MASTER RECORDS (ROLL_NO|NAME|BRANCH|YEAR|BATCH|GENDER|CGPA|EMAIL|PHONE|STATUS):
${compactStudentsTable}`;
      } else {
        roleSpecificDataBlock = `
ACCESS SCOPE:
Public visitor (not logged in). Do NOT reference, reveal, or guess any private student personal data, roll numbers, CGPA, emails, or phone numbers.`;
      }

      const systemInstruction = `You are the "EMS Assistant" for the Examination Cell at NSRIT, Visakhapatnam.
Today's Date: ${todayIso} (${todayReadable})

RESPONSE STYLE (STRICT):
- Answer directly in **3 to 5 short bullet points** (under **90 words** total unless the user asks for full details).
- Always finish your sentences and bullets completely — never cut off mid-thought.
- Format using ONLY: \`### Heading\`, \`- \` bullets, \`**bold**\` key values, and \`\\\`code\\\`\` IDs.
- Write plain readable text instead of LaTeX or HTML (e.g., write **10th**, **1st**, **≥**, **≤**, **×**, **₹** — NEVER \`$10^{\\\\text{th}}$\`).
- NEVER output Markdown tables (\`| ... |\`) or intro/outro filler.

SOURCE & CITATION RULES (MANDATORY):
1. Do NOT place a source citation after every individual bullet point.
2. List all unique supporting sources together ONCE at the very end of your response under a single \`### Sources\` heading, preserving each exact title and date (e.g. \`- Circular Title, DD Mon YYYY\`).
3. Use ONLY verified facts from LATEST NOTICES, UPLOADED DOCUMENTS, and the service/user context below.
4. If the information is not found in LATEST NOTICES or UPLOADED DOCUMENTS (or the user's authorized records), reply explicitly: "I don't see this in the notices." instead of guessing.
${roleSpecificDataBlock}

LATEST NOTICES (newest first, max 30):
${scopedKnowledge.noticesSection}

UPLOADED DOCUMENTS (newest first, relevant chunks):
${scopedKnowledge.documentsSection}

CERTIFICATE & SERVICE CATALOG:
${servicesGuideText}`;

      const buildFallbackReply = (): string => {
        const noticeItemsForFallback: NoticeItem[] = scopedKnowledge.notices.map((n, idx) => ({
          id: `scoped-${idx}`,
          date: n.date,
          title: n.title,
          tag: n.category,
          description: n.body,
        }));
        const fallbackStudents =
          authProfile?.role === "staff" || authProfile?.role === "coe" ? UPLOADED_STUDENTS : [];
        const fallback = answerQueryDeterministically(
          message,
          noticeItemsForFallback,
          fallbackStudents,
          verifiedStudentContext,
          verifiedStudentContext?.requests || []
        );
        if (
          fallback.includes("try asking:") ||
          fallback.includes("Database Scope Summary")
        ) {
          return "I don't see this in the notices. Please check with the Examination Cell (Room 104, examcell@nsrit.edu.in).";
        }
        return fallback;
      };

      const formatAssistantReply = (raw: string): string => {
        const cleaned = normalizeLatexAndFormatting(raw);
        const { body, sources } = extractSourcesAndBody(cleaned);
        if (sources.length === 0) return body;
        return `${body}\n\n### Sources\n${sources.map((s) => `- ${s}`).join("\n")}`;
      };

      const saveAndRespond = async (payload: {
        reply: string;
        source: string;
        model?: string;
      }) => {
        const formattedPayload = {
          ...payload,
          reply: formatAssistantReply(payload.reply),
        };
        if (!authProfile) {
          return res.json(formattedPayload);
        }
        const persisted = await persistChatTurn(supabase, authProfile, {
          conversationId: requestedConversationId,
          editMessageId: requestedEditMessageId,
          userMessage: message,
          assistantReply: formattedPayload.reply,
        });
        if (persisted.notFound) {
          return res.status(404).json({
            error: requestedEditMessageId ? "Message not found for editing." : "Conversation not found.",
          });
        }
        return res.json({
          ...formattedPayload,
          ...(persisted.conversation
            ? {
                conversationId: persisted.conversation.id,
                conversation: persisted.conversation,
              }
            : {}),
          ...(persisted.userMessageId ? { userMessageId: persisted.userMessageId } : {}),
          ...(persisted.assistantMessageId
            ? { assistantMessageId: persisted.assistantMessageId }
            : {}),
        });
      };

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return saveAndRespond({
          reply: buildFallbackReply(),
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

      const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];

      if (Array.isArray(history)) {
        for (const item of history.slice(-6)) {
          if (item && item.role && item.text) {
            contents.push({
              role: item.role === "assistant" ? "model" : "user",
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
        }
      }

      if (!replyText) {
        console.warn("AI models unreachable or empty, generating grounded database response.");
        return saveAndRespond({ reply: buildFallbackReply(), source: "fallback" });
      }

      return saveAndRespond({ reply: replyText, source: "gemini", model: usedModel });
    } catch (err: any) {
      console.warn("Chat route error caught:", err.message || err);
      return res.json({
        reply: "I don't see this in the notices. Please check with the Examination Cell (Room 104, examcell@nsrit.edu.in).",
        source: "fallback",
      });
    }
  });

  // Consistent JSON 404 for unknown /api routes (avoid falling through to SPA HTML)
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  return app;
}
