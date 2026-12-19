import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { NSRIT_NOTICES } from "./src/data/servicesData";
import { UPLOADED_STUDENTS } from "./src/data/uploadedStudents";
import {
  buildStudentSummaryStats,
  formatFullCircularsText,
  formatCompactStudentsTable,
  answerQueryDeterministically,
} from "./src/utils/emsKnowledge";
import type { NoticeItem, StudentProfile } from "./src/types";

dotenv.config();

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "NSRIT Examination Management System (EMS)",
      timestamp: new Date().toISOString(),
    });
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

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.json({
          reply: answerQueryDeterministically(
            message,
            activeNotices,
            allStudents,
            studentContext,
            studentContext?.requests || []
          ),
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
      const compactStudentsTable = formatCompactStudentsTable(allStudents);

      // Construct system instruction with full Circulars + Student Database context
      const systemInstruction = `You are the "EMS Assistant", the official AI virtual assistant for the Examination Cell at Nadimpalli Satyanarayana Raju Institute of Technology (NSRIT), Visakhapatnam.

RESPONSE STYLE (STRICT):
- Keep every answer SHORT, CLEAR, and easy to scan — highlight ONLY the important points.
- Lead directly with the answer in 3 to 6 concise bullet points (aim for under 120 words unless the user explicitly asks for full details).
- Use ONLY simple formatting: ### Headings, "- " bullet points, **bold** key values (dates, fees, roll numbers, CGPA), and \`code\` for IDs.
- NEVER use Markdown tables (| col | col |) — they do not render cleanly in the narrow chat drawer.
- Omit boilerplate ("Copy To", "Office of the Controller of Examinations", repeated intro/outro text, or generic filler).
- For lists (multiple circulars or students), show at most 5–8 items (1 compact line each) and mention the total count if more exist.

LOGGED-IN STUDENT CONTEXT:
${
  studentContext
    ? `Student Name: ${studentContext.name || "N/A"}
Roll Number: ${studentContext.rollNumber || "N/A"}
Branch: ${studentContext.branch || "N/A"}
Current Semester: ${studentContext.year || "N/A"}
Regulation: ${studentContext.regulation || "N/A"}
Active Service Requests:
${
  studentContext.requests && studentContext.requests.length > 0
    ? JSON.stringify(studentContext.requests, null, 2)
    : "No active or past service requests found for this student."
}`
    : "Guest / Public / Examination Cell Query Session."
}

OFFICIAL EXAMINATION CELL NOTICES & CIRCULARS (${activeNotices.length} Total):
${formattedNoticesText}

PRECOMPUTED STUDENT DATABASE STATISTICS (${summaryStats.total} Total Students):
- Gender Breakdown: ${summaryStats.male} Male, ${summaryStats.female} Female
- Overall Average CGPA: ${summaryStats.avgCgpa}
- Branch-wise Breakdown:
${summaryStats.branches
  .map(
    (b) =>
      `  * ${b.branchCode} (${b.branchName}): ${b.count} students (${b.male} Male, ${b.female} Female) | Avg CGPA: ${b.avgCgpa} | Highest CGPA: ${b.maxCgpa} (${b.topper?.name} - ${b.topper?.rollNumber}) | Lowest CGPA: ${b.minCgpa}`
  )
  .join("\n")}
- Overall Top 10 Toppers:
${summaryStats.overallToppers
  .map((t, i) => `  ${i + 1}. ${t.name} (${t.rollNumber}, ${t.branchCode}) - CGPA ${t.cgpa.toFixed(2)}`)
  .join("\n")}

COMPLETE STUDENT MASTER DATABASE (Pipe-delimited):
${compactStudentsTable}

OPERATIONAL RULES:
1. For ANY question about circulars, exam notifications, exam dates, registration fees, late fees, medical emergency fines, batches, regulations (AR23/AR20/AR20 Rev 1.0), or submission instructions (e.g., 10th photocopy, Aadhar card, 50 kb uniform photo with signature, Google Form / mentor submission, hall ticket collection), answer directly and completely using the OFFICIAL EXAMINATION CELL NOTICES & CIRCULARS above.
2. For ANY question about students (looking up by roll number, name, email, phone, branch, CGPA, gender, batch, status, toppers, filtering by CGPA threshold, counting, averages), answer directly and accurately using the PRECOMPUTED STUDENT DATABASE STATISTICS and COMPLETE STUDENT MASTER DATABASE above.
3. For logged-in student request status queries, use the LOGGED-IN STUDENT CONTEXT above and never invent request IDs or statuses.
4. Standard NSRIT EMS certificate services:
   - Provisional Certificate (PC): Fee ₹350, 3-5 working days. Docs: All semester grade memos, SSC marks memo, Aadhaar copy, No-Dues.
   - Consolidated Marks Memo (CMM): Fee ₹450, 5-7 working days. Docs: All semester grade memos, SSC certificate, Student ID.
   - Semester Grade Memo / Duplicate Grade Memo (₹100 / ₹250), Migration Certificate (₹300), Official Sealed Transcripts / WES (₹500-₹700), Bonafide, Certificate Correction.
5. Never invent or guess student records, roll numbers, dates, or fees that are not present in the data above. If something is genuinely not in the provided circulars, student records, or service rules, state clearly that it is not found in the current database and suggest contacting the NSRIT Examination Cell (Room 104, Administrative Block, examcell@nsrit.edu.in).`;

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
        "gemini-2.5-flash",
        "gemini-flash-latest",
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite",
      ];

      let replyText = "";
      let lastError: any = null;

      for (const modelName of candidateModels) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents,
            config: {
              systemInstruction,
              temperature: 0.2,
              maxOutputTokens: 700,
            },
          });
          if (response.text) {
            replyText = response.text;
            break;
          }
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
      }

      return res.json({ reply: replyText });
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
    console.log(`NSRIT EMS Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
