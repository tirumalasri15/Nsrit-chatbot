import { Router } from "express";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getSupabaseAdmin,
  requireAuth,
  type AuthenticatedRequest,
  type ProfileRow,
} from "../supabaseAdmin.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_TITLE_LENGTH = 60;

export interface ChatConversationRow {
  id: string;
  user_id: string;
  role: "student" | "staff" | "coe";
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessageRow {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export function deriveConversationTitle(firstMessage: string): string {
  const singleLine = (firstMessage || "").replace(/\s+/g, " ").trim();
  if (!singleLine) return "New Chat";
  if (singleLine.length <= MAX_TITLE_LENGTH) return singleLine;
  return `${singleLine.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…`;
}

export function isValidConversationId(id: unknown): id is string {
  return typeof id === "string" && UUID_REGEX.test(id.trim());
}

/**
 * Persists a user+assistant exchange inside an existing conversation (verified owned by profile)
 * or creates a new conversation automatically on the first message.
 * When `editMessageId` is supplied, updates that user message in place, deletes subsequent
 * outdated messages (including the previous AI response), and appends the new assistant reply.
 * Fails gracefully (returns null) if the migration tables have not been applied yet.
 */
export async function persistChatTurn(
  supabase: SupabaseClient | null,
  profile: ProfileRow | null,
  params: {
    conversationId?: string | null;
    editMessageId?: string | null;
    userMessage: string;
    assistantReply: string;
  }
): Promise<{
  conversation: ChatConversationRow | null;
  userMessageId?: string;
  assistantMessageId?: string;
  notFound?: boolean;
}> {
  if (!supabase || !profile) {
    return { conversation: null };
  }

  let conversation: ChatConversationRow | null = null;
  const nowIso = new Date().toISOString();

  try {
    if (params.editMessageId) {
      if (!params.conversationId || !isValidConversationId(params.conversationId)) {
        return { conversation: null, notFound: true };
      }

      const { data: existingConv, error: convLookupErr } = await supabase
        .from("chat_conversations")
        .select("id, user_id, role, title, created_at, updated_at")
        .eq("id", params.conversationId.trim())
        .eq("user_id", profile.id)
        .eq("role", profile.role)
        .maybeSingle<ChatConversationRow>();

      if (convLookupErr) {
        console.warn("[chat-history] Edit conversation lookup failed:", convLookupErr.message);
        return { conversation: null };
      }
      if (!existingConv) {
        return { conversation: null, notFound: true };
      }
      conversation = existingConv;

      const { data: rows, error: listErr } = await supabase
        .from("chat_messages")
        .select("id, role, content, created_at")
        .eq("conversation_id", conversation.id)
        .eq("user_id", profile.id)
        .order("created_at", { ascending: true });

      if (listErr) {
        console.warn("[chat-history] Edit message list failed:", listErr.message);
        return { conversation };
      }

      const orderedRows = (rows || []) as ChatMessageRow[];
      const targetIndex = orderedRows.findIndex(
        (m) => m.id === params.editMessageId && m.role === "user"
      );

      if (targetIndex === -1) {
        return { conversation: null, notFound: true };
      }

      const targetMsg = orderedRows[targetIndex];
      const staleIds = orderedRows.slice(targetIndex + 1).map((m) => m.id);

      // Update original user message in place (preserves order & avoids duplicate user rows)
      const { error: updateMsgErr } = await supabase
        .from("chat_messages")
        .update({ content: params.userMessage })
        .eq("id", targetMsg.id)
        .eq("conversation_id", conversation.id)
        .eq("user_id", profile.id);

      if (updateMsgErr) {
        console.warn("[chat-history] Message update failed:", updateMsgErr.message);
        return { conversation };
      }

      // Remove previous AI response and any downstream messages tied to the old text
      for (const staleId of staleIds) {
        const { error: delErr } = await supabase
          .from("chat_messages")
          .delete()
          .eq("id", staleId)
          .eq("conversation_id", conversation.id)
          .eq("user_id", profile.id);
        if (delErr) {
          console.warn("[chat-history] Failed deleting stale message:", delErr.message);
        }
      }

      // Timestamp strictly after the edited user message so sort order stays deterministic
      const replyTime = new Date(
        Math.max(Date.now(), new Date(targetMsg.created_at).getTime() + 1)
      ).toISOString();

      const { data: insertedReply, error: replyErr } = await supabase
        .from("chat_messages")
        .insert({
          conversation_id: conversation.id,
          user_id: profile.id,
          role: "assistant",
          content: params.assistantReply,
          created_at: replyTime,
        })
        .select("id")
        .maybeSingle<{ id: string }>();

      if (replyErr) {
        console.warn("[chat-history] Regenerated reply insert failed:", replyErr.message);
        return { conversation, userMessageId: targetMsg.id };
      }

      // If the very first user message was edited, update the conversation title too
      const convPatch: Record<string, any> = { updated_at: replyTime };
      const firstUserIdx = orderedRows.findIndex((m) => m.role === "user");
      if (targetIndex === firstUserIdx) {
        convPatch.title = deriveConversationTitle(params.userMessage);
      }

      const { data: updatedConv } = await supabase
        .from("chat_conversations")
        .update(convPatch)
        .eq("id", conversation.id)
        .eq("user_id", profile.id)
        .eq("role", profile.role)
        .select("id, user_id, role, title, created_at, updated_at")
        .maybeSingle<ChatConversationRow>();

      return {
        conversation: updatedConv || { ...conversation, ...convPatch },
        userMessageId: targetMsg.id,
        assistantMessageId: insertedReply?.id,
      };
    }

    if (params.conversationId) {
      if (!isValidConversationId(params.conversationId)) {
        return { conversation: null, notFound: true };
      }

      const { data: existing, error: lookupErr } = await supabase
        .from("chat_conversations")
        .select("id, user_id, role, title, created_at, updated_at")
        .eq("id", params.conversationId.trim())
        .eq("user_id", profile.id)
        .eq("role", profile.role)
        .maybeSingle<ChatConversationRow>();

      if (lookupErr) {
        console.warn("[chat-history] Lookup failed:", lookupErr.message);
        return { conversation: null };
      }
      if (!existing) {
        return { conversation: null, notFound: true };
      }
      conversation = existing;
    } else {
      const title = deriveConversationTitle(params.userMessage);
      const { data: created, error: createErr } = await supabase
        .from("chat_conversations")
        .insert({
          user_id: profile.id,
          role: profile.role,
          title,
        })
        .select("id, user_id, role, title, created_at, updated_at")
        .single<ChatConversationRow>();

      if (createErr || !created) {
        console.warn("[chat-history] Conversation create failed:", createErr?.message);
        return { conversation: null };
      }
      conversation = created;
    }

    const userCreatedAt = new Date().toISOString();
    const assistantCreatedAt = new Date(Date.now() + 1).toISOString();

    const { data: insertedRows, error: msgErr } = await supabase
      .from("chat_messages")
      .insert([
        {
          conversation_id: conversation.id,
          user_id: profile.id,
          role: "user",
          content: params.userMessage,
          created_at: userCreatedAt,
        },
        {
          conversation_id: conversation.id,
          user_id: profile.id,
          role: "assistant",
          content: params.assistantReply,
          created_at: assistantCreatedAt,
        },
      ])
      .select("id, role");

    if (msgErr) {
      console.warn("[chat-history] Message insert failed:", msgErr.message);
      return { conversation };
    }

    const userRow = (insertedRows || []).find((r: any) => r.role === "user");
    const assistantRow = (insertedRows || []).find((r: any) => r.role === "assistant");

    const { data: updated } = await supabase
      .from("chat_conversations")
      .update({ updated_at: nowIso })
      .eq("id", conversation.id)
      .eq("user_id", profile.id)
      .eq("role", profile.role)
      .select("id, user_id, role, title, created_at, updated_at")
      .maybeSingle<ChatConversationRow>();

    return {
      conversation: updated || { ...conversation, updated_at: nowIso },
      userMessageId: userRow?.id,
      assistantMessageId: assistantRow?.id,
    };
  } catch (err: any) {
    console.warn("[chat-history] Persistence error:", err?.message || err);
    return { conversation: null };
  }
}

export function createChatHistoryRouter(): Router {
  const router = Router();

  // List only the authenticated user's own conversations (newest first)
  router.get("/", requireAuth(), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;

    const { data, error } = await supabase
      .from("chat_conversations")
      .select("id, user_id, role, title, created_at, updated_at")
      .eq("user_id", profile.id)
      .eq("role", profile.role)
      .order("updated_at", { ascending: false })
      .limit(50);

    if (error) {
      console.warn("[chat-history] List failed:", error.message);
      return res.status(500).json({ error: "Failed to load chat history." });
    }

    return res.json({ conversations: data || [] });
  });

  // Load all messages for one conversation strictly owned by the authenticated user
  router.get("/:id/messages", requireAuth(), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;
    const conversationId = req.params.id;

    if (!isValidConversationId(conversationId)) {
      return res.status(400).json({ error: "Invalid conversation ID." });
    }

    const { data: conversation, error: convErr } = await supabase
      .from("chat_conversations")
      .select("id, user_id, role, title, created_at, updated_at")
      .eq("id", conversationId.trim())
      .eq("user_id", profile.id)
      .eq("role", profile.role)
      .maybeSingle<ChatConversationRow>();

    if (convErr) {
      return res.status(500).json({ error: "Failed to load conversation." });
    }
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found." });
    }

    const { data: rows, error: msgErr } = await supabase
      .from("chat_messages")
      .select("id, role, content, created_at")
      .eq("conversation_id", conversation.id)
      .eq("user_id", profile.id)
      .order("created_at", { ascending: true });

    if (msgErr) {
      return res.status(500).json({ error: "Failed to load conversation messages." });
    }

    const messages = (rows || []).map((m: any) => ({
      id: m.id,
      role: m.role === "assistant" ? "assistant" : "user",
      text: m.content,
      timestamp: new Date(m.created_at).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    }));

    return res.json({ conversation, messages });
  });

  return router;
}
