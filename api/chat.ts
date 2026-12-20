import { GoogleGenAI } from '@google/genai';
import { NSRIT_NOTICES, NSRIT_SERVICES } from '../src/data/servicesData';
import { UPLOADED_STUDENTS } from '../src/data/uploadedStudents';
import {
  buildStudentSummaryStats,
  formatFullCircularsText,
  formatCompactStudentsTable,
  answerQueryDeterministically,
} from '../src/utils/emsKnowledge';
import type { NoticeItem, StudentProfile } from '../src/types';

export const config = {
  maxDuration: 30,
};

function parseBody(body: any): Record<string, any> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }
  return body;
}

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const body = parseBody(req.body);
  const { message, history, studentContext, notices, students } = body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message is required.' });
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

  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      console.warn('[/api/chat] GEMINI_API_KEY is missing; returning deterministic fallback.');
      return res.status(200).json({
        reply: answerQueryDeterministically(
          message,
          activeNotices,
          allStudents,
          studentContext,
          studentContext?.requests || []
        ),
        source: 'fallback',
        reason: 'missing_api_key',
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const formattedNoticesText = formatFullCircularsText(activeNotices);
    const summaryStats = buildStudentSummaryStats(allStudents);

    // Include full student master table only when the query or recent history references students
    const combinedQueryText = `${message} ${
      Array.isArray(history) ? history.slice(-2).map((h: any) => h?.text || '').join(' ') : ''
    }`.toLowerCase();
    const needsStudentRoster =
      /\b\d{2}[a-z0-9]{4}\d{2}[a-z0-9]{2}\b/i.test(combinedQueryText) ||
      /\b(student|students|cgpa|gpa|topper|rank|branch|cse|ece|eee|csm|csd|ce|me|honors|minors|roll|phone|email|list|find|search|who|average|count|highest|lowest)\b/.test(
        combinedQueryText
      );
    const compactStudentsTable = needsStudentRoster
      ? formatCompactStudentsTable(allStudents)
      : '(Omitted for non-student query; branch summary stats provided above.)';

    const servicesGuideText = NSRIT_SERVICES.map(
      (s) =>
        `- ${s.name} (${s.code}): ₹${s.fee}, ${s.estimatedTime}. Docs: ${s.requiredDocuments.slice(0, 3).join(', ')}.`
    ).join('\n');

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
    ? `Student: ${studentContext.name || 'N/A'} (${studentContext.rollNumber || 'N/A'}, ${studentContext.branch || 'N/A'}, ${studentContext.year || 'N/A'}, ${studentContext.regulation || 'N/A'})
Requests: ${
        studentContext.requests && studentContext.requests.length > 0
          ? JSON.stringify(studentContext.requests)
          : 'None'
      }`
    : 'Guest / Public Query'
}

OFFICIAL CIRCULARS (${activeNotices.length} Total):
${formattedNoticesText}

STUDENT STATS (${summaryStats.total} Total • Avg CGPA ${summaryStats.avgCgpa} • ${summaryStats.male}M / ${summaryStats.female}F):
${summaryStats.branches
  .map(
    (b) =>
      `- ${b.branchCode}: ${b.count} (${b.male}M/${b.female}F), Avg ${b.avgCgpa}, Top: ${b.topper?.name} (${b.topper?.rollNumber}, ${b.maxCgpa})`
  )
  .join('\n')}
Top 10 Overall:
${summaryStats.overallToppers
  .map((t, i) => `${i + 1}. ${t.name} (${t.rollNumber}, ${t.branchCode}) ${t.cgpa.toFixed(2)}`)
  .join('\n')}

STUDENT MASTER RECORDS (ROLL_NO|NAME|BRANCH|YEAR|BATCH|GENDER|CGPA|EMAIL|PHONE|STATUS):
${compactStudentsTable}

CERTIFICATE & SERVICE CATALOG:
${servicesGuideText}

RULES:
1. Use ONLY verified facts from the circulars, student records, and service catalog above.
2. Never invent roll numbers, dates, fees, or statuses. If not found, reply in 1 line and direct to Room 104 (examcell@nsrit.edu.in).`;

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    if (Array.isArray(history)) {
      for (const item of history.slice(-6)) {
        if (item && item.role && item.text) {
          contents.push({
            role: item.role === 'assistant' || item.role === 'model' ? 'model' : 'user',
            parts: [{ text: String(item.text) }],
          });
        }
      }
    }
    contents.push({ role: 'user', parts: [{ text: message }] });

    const candidateModels = [
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite-preview',
      'gemini-3.1-flash-lite',
    ];

    let replyText = '';
    let usedModel = '';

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
        if (response.text && finishReason !== 'MAX_TOKENS') {
          replyText = response.text.trim();
          usedModel = modelName;
          break;
        }
        console.warn(`Model ${modelName} returned incomplete output (finishReason=${finishReason}).`);
      } catch (err: any) {
        console.warn(`Model ${modelName} call failed:`, err?.message || err);
      }
    }

    if (!replyText) {
      return res.status(200).json({
        reply: answerQueryDeterministically(
          message,
          activeNotices,
          allStudents,
          studentContext,
          studentContext?.requests || []
        ),
        source: 'fallback',
        reason: 'models_unavailable',
      });
    }

    return res.status(200).json({
      reply: replyText,
      source: 'gemini',
      model: usedModel,
    });
  } catch (err: any) {
    console.warn('Gemini API error in Vercel handler:', err?.message || err);
    return res.status(200).json({
      reply: answerQueryDeterministically(
        message,
        activeNotices,
        allStudents,
        studentContext,
        studentContext?.requests || []
      ),
      source: 'fallback',
      reason: 'handler_error',
    });
  }
}
