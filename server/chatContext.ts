import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProfileRow } from "./supabaseAdmin.js";

const CACHE_TTL_MS = 30_000; // 30-second cache
const CHUNK_SIZE_CHARS = 800;
const CHUNK_OVERLAP_CHARS = 120;
const MAX_CHUNKS_TO_RETURN = 5;
const LONG_DOC_THRESHOLD_CHARS = 3200;

const STOPWORDS = new Set([
  "the", "is", "at", "which", "on", "for", "and", "or", "to", "in", "of", "a", "an",
  "are", "was", "were", "be", "been", "with", "this", "that", "from", "what", "when",
  "where", "who", "how", "can", "will", "about", "please", "tell", "me", "my", "any",
  "does", "do", "did", "have", "has", "had", "into", "by", "as", "it",
]);

export interface NoticeSummary {
  title: string;
  body: string;
  category: string;
  date: string;
  audience: string;
  timestampMs: number;
}

export interface DocumentTextRow {
  id: string;
  title: string;
  category: string;
  file_path: string;
  content: string;
  uploaded_by: string | null;
  target_role?: string | null;
  department_code?: string | null;
  created_at: string;
}

interface GlobalKnowledgeCache {
  loadedAt: number;
  announcements: any[];
  documents: DocumentTextRow[];
}

let globalCache: GlobalKnowledgeCache | null = null;
const userNotificationsCache = new Map<string, { loadedAt: number; items: any[] }>();

export function invalidateChatKnowledgeCache(userId?: string): void {
  globalCache = null;
  if (userId) {
    userNotificationsCache.delete(userId);
  } else {
    userNotificationsCache.clear();
  }
}

async function getCachedGlobalRows(supabase: SupabaseClient | null): Promise<{
  announcements: any[];
  documents: DocumentTextRow[];
}> {
  if (!supabase) {
    return { announcements: [], documents: [] };
  }

  const now = Date.now();
  if (globalCache && now - globalCache.loadedAt < CACHE_TTL_MS) {
    return { announcements: globalCache.announcements, documents: globalCache.documents };
  }

  const [annRes, docRes] = await Promise.all([
    supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("documents_text")
      .select("id, title, category, file_path, content, uploaded_by, target_role, department_code, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const announcements = annRes.error ? [] : annRes.data || [];
  let documents: DocumentTextRow[] = [];

  if (docRes.error) {
    // Retry without optional role columns if base schema only has required columns
    const fallbackDocRes = await supabase
      .from("documents_text")
      .select("id, title, category, file_path, content, uploaded_by, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    documents = (fallbackDocRes.data as DocumentTextRow[]) || [];
  } else {
    documents = (docRes.data as DocumentTextRow[]) || [];
  }

  // Sort strictly newest-first by publication_date / created_at
  announcements.sort((a: any, b: any) => {
    const tA = new Date(a.publication_date || a.created_at || 0).getTime();
    const tB = new Date(b.publication_date || b.created_at || 0).getTime();
    return tB - tA;
  });

  globalCache = {
    loadedAt: now,
    announcements,
    documents,
  };

  return { announcements, documents };
}

async function getCachedUserNotifications(
  supabase: SupabaseClient | null,
  userId: string
): Promise<any[]> {
  if (!supabase) return [];

  const now = Date.now();
  const cached = userNotificationsCache.get(userId);
  if (cached && now - cached.loadedAt < CACHE_TTL_MS) {
    return cached.items;
  }

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);

  const items = error
    ? []
    : (data || []).filter(
        (n: any) => !n.delivery_status || n.delivery_status === "sent" || n.delivery_status === "pending"
      );

  userNotificationsCache.set(userId, { loadedAt: now, items });
  return items;
}

function isAnnouncementVisible(row: any, profile: ProfileRow | null): boolean {
  const status = row.status || "published";
  if (status !== "published" && profile?.role !== "coe") {
    return false;
  }
  if (status === "draft" && profile?.role !== "coe") {
    return false;
  }

  const now = Date.now();
  if (row.publication_date && new Date(row.publication_date).getTime() > now && profile?.role !== "coe") {
    return false;
  }
  if (row.expiry_date && new Date(row.expiry_date).getTime() <= now && profile?.role !== "coe") {
    return false;
  }

  // Public (unauthenticated) users only get truly public notices
  if (!profile) {
    if (row.target_role && row.target_role !== "all") return false;
    if (row.department_code || row.branch_code) return false;
    if (Array.isArray(row.target_user_ids) && row.target_user_ids.length > 0) return false;
    return true;
  }

  if (profile.role === "coe") return true;

  if (row.target_role && row.target_role !== "all" && row.target_role !== profile.role) {
    return false;
  }

  const branchRestriction = row.department_code || row.branch_code;
  if (branchRestriction && profile.branch_code && branchRestriction !== profile.branch_code) {
    return false;
  }
  if (branchRestriction && !profile.branch_code) {
    return false;
  }

  if (
    Array.isArray(row.target_user_ids) &&
    row.target_user_ids.length > 0 &&
    !row.target_user_ids.includes(profile.id)
  ) {
    return false;
  }

  return true;
}

function isDocumentVisible(
  doc: DocumentTextRow,
  profile: ProfileRow | null,
  announcementByPath: Map<string, any>
): boolean {
  const linkedAnn = doc.file_path ? announcementByPath.get(doc.file_path) : undefined;
  if (linkedAnn) {
    return isAnnouncementVisible(linkedAnn, profile);
  }

  const targetRole = doc.target_role || "all";
  const dept = doc.department_code || null;

  if (!profile) {
    return targetRole === "all" && !dept;
  }

  if (profile.role === "coe") return true;
  if (targetRole !== "all" && targetRole !== profile.role) return false;
  if (dept && (!profile.branch_code || profile.branch_code !== dept)) return false;

  return true;
}

function formatDateLabel(iso?: string | null): string {
  if (!iso) return "Unknown Date";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatAudienceLabel(row: any): string {
  const role = row.target_role || "all";
  const dept = row.department_code || row.branch_code || "";
  if (Array.isArray(row.target_user_ids) && row.target_user_ids.length > 0) {
    return "Selected Users";
  }
  if (role === "all" && !dept) return "Public / All Users";
  return dept ? `${role.toUpperCase()} (${dept} Dept)` : `${role.toUpperCase()}`;
}

export function splitTextIntoChunks(text: string): string[] {
  const cleaned = text.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];
  if (cleaned.length <= CHUNK_SIZE_CHARS) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length) {
    let end = Math.min(start + CHUNK_SIZE_CHARS, cleaned.length);
    if (end < cleaned.length) {
      const lastNewline = cleaned.lastIndexOf("\n", end);
      const lastSpace = cleaned.lastIndexOf(" ", end);
      if (lastNewline > start + CHUNK_SIZE_CHARS * 0.5) {
        end = lastNewline;
      } else if (lastSpace > start + CHUNK_SIZE_CHARS * 0.5) {
        end = lastSpace;
      }
    }
    const piece = cleaned.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end >= cleaned.length) break;
    start = Math.max(end - CHUNK_OVERLAP_CHARS, start + 1);
  }
  return chunks;
}

function extractKeywords(query: string): string[] {
  return Array.from(
    new Set(
      query
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .map((w) => w.trim())
        .filter((w) => w.length >= 2 && !STOPWORDS.has(w))
    )
  );
}

/**
 * Selects up to 5 chunks most relevant to the user's question when uploaded document text is long.
 * Keeps newest documents prioritized on ties.
 */
export function selectDocumentChunksForPrompt(
  documents: DocumentTextRow[],
  question: string
): Array<{
  title: string;
  category: string;
  date: string;
  chunkIndex: number;
  totalChunks: number;
  text: string;
}> {
  const nonEmptyDocs = documents.filter((d) => d.content && d.content.trim().length > 0);
  if (nonEmptyDocs.length === 0) return [];

  const totalChars = nonEmptyDocs.reduce((acc, d) => acc + d.content.length, 0);
  const allChunks = nonEmptyDocs.flatMap((doc, docOrderIdx) => {
    const parts = splitTextIntoChunks(doc.content);
    const date = formatDateLabel(doc.created_at);
    return parts.map((text, idx) => ({
      title: doc.title,
      category: doc.category || "Document",
      date,
      chunkIndex: idx + 1,
      totalChunks: parts.length,
      text,
      docOrderIdx,
    }));
  });

  if (totalChars <= LONG_DOC_THRESHOLD_CHARS && allChunks.length <= MAX_CHUNKS_TO_RETURN) {
    return allChunks;
  }

  const normalizedQuestion = question.toLowerCase().trim();
  const keywords = extractKeywords(question);

  const scored = allChunks.map((chunk) => {
    const haystack = `${chunk.title} ${chunk.category} ${chunk.text}`.toLowerCase();
    let score = 0;

    if (normalizedQuestion.length >= 5 && haystack.includes(normalizedQuestion)) {
      score += 12;
    }

    for (const kw of keywords) {
      if (chunk.title.toLowerCase().includes(kw)) score += 3;
      if (chunk.category.toLowerCase().includes(kw)) score += 2;
      let idx = 0;
      let hits = 0;
      while ((idx = haystack.indexOf(kw, idx)) !== -1 && hits < 6) {
        hits += 1;
        idx += kw.length;
      }
      score += hits * 1.5;
    }

    // Small recency bonus (newest documents first)
    const recencyTieBreak = Math.max(0, 1 - chunk.docOrderIdx * 0.05);
    return { chunk, score: score + recencyTieBreak * 0.1 };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, MAX_CHUNKS_TO_RETURN).map((s) => s.chunk);
}

export async function loadScopedChatKnowledge(
  supabase: SupabaseClient | null,
  profile: ProfileRow | null,
  question: string
): Promise<{
  notices: NoticeSummary[];
  noticesSection: string;
  documentsSection: string;
  fromCache: boolean;
}> {
  const wasCached = Boolean(globalCache && Date.now() - globalCache.loadedAt < CACHE_TTL_MS);
  const { announcements, documents } = await getCachedGlobalRows(supabase);

  const announcementByPath = new Map<string, any>();
  for (const a of announcements) {
    if (a.attachment_path) announcementByPath.set(a.attachment_path, a);
  }

  // Filter announcements by role/branch/visibility
  const visibleAnnouncements: NoticeSummary[] = announcements
    .filter((a) => isAnnouncementVisible(a, profile))
    .map((a) => {
      const iso = a.publication_date || a.created_at;
      return {
        title: a.title,
        body: a.body,
        category: a.category || "Circular",
        date: formatDateLabel(iso),
        audience: formatAudienceLabel(a),
        timestampMs: new Date(iso || 0).getTime(),
      };
    });

  // For authenticated users ONLY: merge their personal DB notifications
  const personalNotifications: NoticeSummary[] = [];
  if (profile) {
    const rawNotifs = await getCachedUserNotifications(supabase, profile.id);
    for (const n of rawNotifs) {
      const iso = n.sent_at || n.created_at;
      personalNotifications.push({
        title: n.title,
        body: n.message,
        category: n.category || "Personal Notification",
        date: formatDateLabel(iso),
        audience: `${profile.full_name || profile.role} (${profile.role})`,
        timestampMs: new Date(iso || 0).getTime(),
      });
    }
  }

  // Merge newest first and take latest 30
  const combinedNotices = [...visibleAnnouncements, ...personalNotifications]
    .sort((a, b) => b.timestampMs - a.timestampMs)
    .slice(0, 30);

  const noticesSection =
    combinedNotices.length === 0
      ? "No matching notices or notifications are currently available."
      : combinedNotices
          .map(
            (n, i) =>
              `${i + 1}. **${n.title}** | Category: ${n.category} | Date: ${n.date} | For: ${n.audience}\n   ${n.body}`
          )
          .join("\n");

  const visibleDocuments = documents.filter((d) =>
    isDocumentVisible(d, profile, announcementByPath)
  );
  const selectedChunks = selectDocumentChunksForPrompt(visibleDocuments, question);

  const documentsSection =
    selectedChunks.length === 0
      ? "No uploaded circular/document text matching your access scope."
      : selectedChunks
          .map(
            (c, i) =>
              `${i + 1}. [${c.title} | Category: ${c.category} | Date: ${c.date} | Chunk ${c.chunkIndex}/${c.totalChunks}]\n${c.text}`
          )
          .join("\n\n");

  return {
    notices: combinedNotices,
    noticesSection,
    documentsSection,
    fromCache: wasCached,
  };
}
