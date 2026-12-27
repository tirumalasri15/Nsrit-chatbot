import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  Bot,
  X,
  Send,
  RefreshCcw,
  User,
  Plus,
  MessageSquare,
  History,
  Pencil,
  Check,
  AlertCircle,
} from 'lucide-react';
import {
  StudentProfile,
  ServiceRequest,
  ChatMessage,
  ChatConversation,
  NoticeItem,
} from '../../types';
import { answerQueryDeterministically } from '../../utils/emsKnowledge';
import {
  extractSourcesAndBody,
  normalizeLatexAndFormatting,
} from '../../utils/chatFormatter';
import { deleteChatHistory, getChatStorageKey, useAuth } from '../../context/AuthContext';
import { apiClient } from '../../services/apiClient';

interface ChatbotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  student?: StudentProfile | null;
  studentRequests?: ServiceRequest[];
  students?: StudentProfile[];
  notices?: NoticeItem[];
}

function createWelcomeMessage(displayName?: string | null, id = 'welcome-1'): ChatMessage {
  const firstName = displayName ? displayName.trim().split(' ')[0] : '';
  return {
    id,
    role: 'assistant',
    text: `Hi ${
      firstName || 'there'
    }! I am the **NSRIT EMS Assistant**.\n\nAsk me about:\n- Exam procedures & certificate services\n- Required documents & processing times\n- Your application & circular updates`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

function loadChatMessages(storageKey: string, displayName?: string | null): ChatMessage[] {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          Array.isArray(parsed) &&
          parsed.length > 0 &&
          parsed.every(
            (m) =>
              m &&
              typeof m.id === 'string' &&
              (m.role === 'user' || m.role === 'assistant') &&
              typeof m.text === 'string' &&
              typeof m.timestamp === 'string'
          )
        ) {
          return parsed as ChatMessage[];
        }
      }
    } catch {
      // ignore corrupted storage entry and fall back to fresh welcome message
    }
  }
  return [createWelcomeMessage(displayName)];
}

function saveChatMessages(storageKey: string, msgs: ChatMessage[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(msgs));
  } catch {
    // ignore storage quota errors
  }
}

export const ChatbotDrawer: React.FC<ChatbotDrawerProps> = ({
  isOpen,
  onClose,
  student,
  studentRequests = [],
  students: propStudents,
  notices: propNotices,
}) => {
  const { session, profile } = useAuth();
  const userRole = profile?.role ?? null;
  const userId = profile?.id ?? null;
  const accessToken = session?.access_token ?? null;
  const isAuthenticated = Boolean(userId && userRole && accessToken);
  const isStaffOrCoe = userRole === 'staff' || userRole === 'coe';
  const isStudent = userRole === 'student';

  // Only allow role-scoped data in local fallback helpers
  const activeStudents = isStaffOrCoe ? propStudents || [] : [];
  const activeStudent = isStudent ? student || null : null;
  const activeStudentRequests = isStudent ? studentRequests : [];
  const activeNotices = propNotices || [];

  const chatStorageKey = useMemo(() => getChatStorageKey(userRole, userId), [userRole, userId]);
  const welcomeName = isStudent
    ? activeStudent?.name || profile?.full_name || null
    : profile?.full_name || null;

  // Bind messages strictly to the storage key they belong to so user/role transitions never bleed across.
  const [chatState, setChatState] = useState<{ key: string; messages: ChatMessage[] }>(() => ({
    key: chatStorageKey,
    messages: loadChatMessages(chatStorageKey, welcomeName),
  }));

  // Persistent per-user Supabase chat history state
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingConversation, setIsLoadingConversation] = useState(false);
  const [showMobileHistory, setShowMobileHistory] = useState(false);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);
  const activeChatKeyRef = useRef<string>(chatStorageKey);
  const activeConversationIdRef = useRef<string | null>(null);
  const historyLoadSeqRef = useRef(0);
  const conversationLoadSeqRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  const messages =
    chatState.key === chatStorageKey ? chatState.messages : [createWelcomeMessage(welcomeName)];

  const refreshConversations = useCallback(async () => {
    if (!isAuthenticated) {
      setConversations([]);
      setIsLoadingHistory(false);
      return;
    }
    const requestKey = activeChatKeyRef.current;
    const seq = ++historyLoadSeqRef.current;
    setIsLoadingHistory(true);
    try {
      const res = await apiClient.fetchChatConversations();
      if (activeChatKeyRef.current !== requestKey || historyLoadSeqRef.current !== seq) return;
      setConversations(res.conversations || []);
    } catch {
      if (activeChatKeyRef.current !== requestKey || historyLoadSeqRef.current !== seq) return;
    } finally {
      if (activeChatKeyRef.current === requestKey && historyLoadSeqRef.current === seq) {
        setIsLoadingHistory(false);
      }
    }
  }, [isAuthenticated]);

  // On logout, login, or user/role switch: abort in-flight request, clear in-memory chat, and load only this key's history.
  useEffect(() => {
    const prevKey = activeChatKeyRef.current;
    if (prevKey !== chatStorageKey) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      historyLoadSeqRef.current += 1;
      conversationLoadSeqRef.current += 1;
      activeChatKeyRef.current = chatStorageKey;
      activeConversationIdRef.current = null;
      setConversations([]);
      setActiveConversationId(null);
      setIsLoadingHistory(false);
      setIsLoadingConversation(false);
      setShowMobileHistory(false);
      setInput('');
      setIsLoading(false);
      setErrorMsg(null);
      setEditingMessageId(null);
      setEditDraft('');
      setChatState({
        key: chatStorageKey,
        messages: loadChatMessages(chatStorageKey, welcomeName),
      });
    }
  }, [chatStorageKey, welcomeName]);

  // Load saved conversations from Supabase when authenticated and drawer opens / user switches.
  useEffect(() => {
    if (isAuthenticated && isOpen) {
      refreshConversations();
    } else if (!isAuthenticated) {
      setConversations([]);
      setActiveConversationId(null);
    }
  }, [isAuthenticated, isOpen, chatStorageKey, refreshConversations]);

  // Persist messages strictly under the matching user/role key.
  useEffect(() => {
    if (chatState.key === chatStorageKey) {
      saveChatMessages(chatStorageKey, chatState.messages);
    }
  }, [chatState, chatStorageKey]);

  // Abort any in-flight request if the drawer unmounts.
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
      scrollToBottom();
    }
  }, [isOpen, chatState]);

  const quickPrompts = isStaffOrCoe
    ? [
        'What are the latest circulars & exam fees?',
        'Branch-wise student summary & toppers',
        '5th Sem Regular AR23 last date & fee',
        '7th Sem Supplementary 2022 batch details',
        'Students with CGPA above 9.0',
        'What documents are needed for 7th Sem Regular?',
      ]
    : isStudent
      ? [
          'What are the latest circulars & exam fees?',
          '5th Sem Regular AR23 last date & fee',
          '7th Sem Supplementary 2022 batch details',
          activeStudentRequests.length > 0
            ? 'What is the status of my active request?'
            : 'What documents are needed for 7th Sem Regular?',
        ]
      : [
          'What are the latest circulars & exam fees?',
          '5th Sem Regular AR23 last date & fee',
          '7th Sem Supplementary 2022 batch details',
          'What documents are needed for 7th Sem Regular?',
        ];

  const handleNewChat = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    conversationLoadSeqRef.current += 1;
    activeConversationIdRef.current = null;
    setActiveConversationId(null);
    setIsLoadingConversation(false);
    setIsLoading(false);
    setErrorMsg(null);
    setEditingMessageId(null);
    setEditDraft('');
    setInput('');
    setShowMobileHistory(false);
    deleteChatHistory(chatStorageKey);
    setChatState({
      key: chatStorageKey,
      messages: [createWelcomeMessage(welcomeName, `welcome-${Date.now()}`)],
    });
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleSelectConversation = async (conversation: ChatConversation) => {
    if (!isAuthenticated) return;
    if (activeConversationIdRef.current === conversation.id && !isLoadingConversation) {
      setShowMobileHistory(false);
      return;
    }

    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    const requestKey = activeChatKeyRef.current;
    const seq = ++conversationLoadSeqRef.current;
    setIsLoading(false);
    setErrorMsg(null);
    setEditingMessageId(null);
    setEditDraft('');
    setIsLoadingConversation(true);
    activeConversationIdRef.current = conversation.id;
    setActiveConversationId(conversation.id);
    setShowMobileHistory(false);

    try {
      const res = await apiClient.fetchChatConversationMessages(conversation.id);
      if (activeChatKeyRef.current !== requestKey || conversationLoadSeqRef.current !== seq) return;
      const loadedMessages =
        res.messages && res.messages.length > 0
          ? res.messages
          : [createWelcomeMessage(welcomeName)];
      setChatState({ key: requestKey, messages: loadedMessages });
    } catch (err: any) {
      if (activeChatKeyRef.current !== requestKey || conversationLoadSeqRef.current !== seq) return;
      console.warn('Failed to load conversation messages:', err);
    } finally {
      if (activeChatKeyRef.current === requestKey && conversationLoadSeqRef.current === seq) {
        setIsLoadingConversation(false);
      }
    }
  };

  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  const handleStartEdit = (msg: ChatMessage) => {
    if (isLoading || isLoadingConversation || msg.role !== 'user') return;
    setErrorMsg(null);
    setEditingMessageId(msg.id);
    setEditDraft(msg.text);
    setTimeout(() => {
      const el = editTextareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    }, 30);
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditDraft('');
  };

  const handleSaveEdit = async (targetMsg: ChatMessage) => {
    const editedText = editDraft.trim();
    if (!editedText || isLoading || isLoadingConversation) return;

    if (editedText === targetMsg.text.trim()) {
      handleCancelEdit();
      return;
    }

    const requestKey = activeChatKeyRef.current;
    const requestConversationId = activeConversationIdRef.current;
    const previousMessages = chatState.key === requestKey ? chatState.messages : [];
    const targetIndex = previousMessages.findIndex(
      (m) => m.id === targetMsg.id && m.role === 'user'
    );
    if (targetIndex === -1) {
      handleCancelEdit();
      return;
    }

    const priorMessages = previousMessages.slice(0, targetIndex);
    const priorHistory = priorMessages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-6)
      .map((m) => ({
        role: m.role,
        text: m.text,
      }));

    const updatedUserMsg: ChatMessage = {
      ...targetMsg,
      text: editedText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Replace user message in place & drop the old AI response (and any downstream turns)
    setEditingMessageId(null);
    setEditDraft('');
    setErrorMsg(null);
    setChatState({
      key: requestKey,
      messages: [...priorMessages, updatedUserMsg],
    });
    setIsLoading(true);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const isPersistedEdit =
      isAuthenticated && Boolean(requestConversationId) && UUID_RE.test(targetMsg.id);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          message: editedText,
          history: priorHistory,
          ...(isAuthenticated && requestConversationId
            ? { conversationId: requestConversationId }
            : {}),
          ...(isPersistedEdit ? { editMessageId: targetMsg.id } : {}),
        }),
      });

      if (activeChatKeyRef.current !== requestKey || controller.signal.aborted) return;

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to regenerate response.');
      }

      const data = await res.json();
      if (activeChatKeyRef.current !== requestKey || controller.signal.aborted) return;

      if (isAuthenticated && data.conversation && data.conversation.id) {
        const savedConv = data.conversation as ChatConversation;
        if (activeConversationIdRef.current === requestConversationId) {
          activeConversationIdRef.current = savedConv.id;
          setActiveConversationId(savedConv.id);
        }
        setConversations((prev) => [savedConv, ...prev.filter((c) => c.id !== savedConv.id)]);
      }

      const syncedUserMsg: ChatMessage = data.userMessageId
        ? { ...updatedUserMsg, id: data.userMessageId }
        : updatedUserMsg;

      const botMsg: ChatMessage = {
        id: data.assistantMessageId || `bot-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'I could not retrieve an answer. Please reach out to the Examination Cell.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChatState({
        key: requestKey,
        messages: [...priorMessages, syncedUserMsg, botMsg],
      });
    } catch (err: any) {
      if (err?.name === 'AbortError' || activeChatKeyRef.current !== requestKey) return;
      console.warn('Edit message regeneration failed:', err);
      // Restore original conversation so user never loses history on network/server failure
      setChatState({ key: requestKey, messages: previousMessages });
      setErrorMsg(
        err?.message || 'Could not update your message and regenerate the reply. Please try again.'
      );
    } finally {
      if (activeChatKeyRef.current === requestKey && !controller.signal.aborted) {
        setIsLoading(false);
      }
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading || isLoadingConversation) return;

    const requestKey = activeChatKeyRef.current;
    const requestConversationId = activeConversationIdRef.current;
    const currentMessages = chatState.key === requestKey ? chatState.messages : [];
    const currentHistory = currentMessages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-6)
      .map((m) => ({
        role: m.role,
        text: m.text,
      }));

    const tempUserId = `user-${Date.now()}`;
    const userMsg: ChatMessage = {
      id: tempUserId,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setEditingMessageId(null);
    setEditDraft('');
    setChatState((prev) => ({
      key: requestKey,
      messages: prev.key === requestKey ? [...prev.messages, userMsg] : [userMsg],
    }));
    setInput('');
    setIsLoading(true);
    setErrorMsg(null);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      // Send only the current user's history; server derives role & user id exclusively from the verified token.
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          history: currentHistory,
          ...(isAuthenticated && requestConversationId
            ? { conversationId: requestConversationId }
            : {}),
        }),
      });

      if (activeChatKeyRef.current !== requestKey || controller.signal.aborted) return;

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Server returned an error');
      }

      const data = await res.json();
      if (activeChatKeyRef.current !== requestKey || controller.signal.aborted) return;

      // Update saved conversation metadata immediately so new chats appear at top of sidebar
      if (isAuthenticated && data.conversation && data.conversation.id) {
        const savedConv = data.conversation as ChatConversation;
        if (activeConversationIdRef.current === requestConversationId) {
          activeConversationIdRef.current = savedConv.id;
          setActiveConversationId(savedConv.id);
        }
        setConversations((prev) => [savedConv, ...prev.filter((c) => c.id !== savedConv.id)]);
      }

      const botMsg: ChatMessage = {
        id: data.assistantMessageId || `bot-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'I could not retrieve an answer. Please reach out to the Examination Cell.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChatState((prev) => {
        if (prev.key !== requestKey) return prev;
        const updatedMsgs = prev.messages.map((m) =>
          m.id === tempUserId && data.userMessageId ? { ...m, id: data.userMessageId } : m
        );
        return { key: requestKey, messages: [...updatedMsgs, botMsg] };
      });
    } catch (err: any) {
      if (err?.name === 'AbortError' || activeChatKeyRef.current !== requestKey) return;
      console.warn('Chat service call failed, providing fail-safe answer:', err);
      const fallbackText = getSmartFallbackResponse(text, activeStudent, activeStudentRequests);
      const fallbackMsg: ChatMessage = {
        id: `bot-fallback-${Date.now()}`,
        role: 'assistant',
        text: fallbackText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatState((prev) =>
        prev.key === requestKey
          ? { key: requestKey, messages: [...prev.messages, fallbackMsg] }
          : prev
      );
    } finally {
      if (activeChatKeyRef.current === requestKey && !controller.signal.aborted) {
        setIsLoading(false);
      }
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const getSmartFallbackResponse = (
    userText: string,
    studentProfile?: StudentProfile | null,
    requests: ServiceRequest[] = []
  ): string => {
    return answerQueryDeterministically(
      userText,
      activeNotices,
      activeStudents,
      studentProfile,
      requests
    );
  };

  const handleClearChat = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    conversationLoadSeqRef.current += 1;
    activeConversationIdRef.current = null;
    setActiveConversationId(null);
    setIsLoadingConversation(false);
    setIsLoading(false);
    setErrorMsg(null);
    setEditingMessageId(null);
    setEditDraft('');
    deleteChatHistory(chatStorageKey);
    const resetMsg: ChatMessage = {
      id: 'welcome-reset',
      role: 'assistant',
      text: `Chat history cleared. How can I help you with NSRIT examination services?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setChatState({ key: chatStorageKey, messages: [resetMsg] });
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1E3A5F]/35 backdrop-blur-[1px] no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${
          isAuthenticated ? 'sm:w-[660px]' : 'sm:w-[440px]'
        } h-full bg-white shadow-2xl flex border-l border-[#E5EAF1] relative`}
        role="dialog"
        aria-label="EMS Assistant Chat"
      >
        {/* Left Chat History Sidebar (logged-in users only) */}
        {isAuthenticated && (
          <aside
            className={`${
              showMobileHistory ? 'flex absolute inset-y-0 left-0 z-20 shadow-xl' : 'hidden sm:flex'
            } w-[220px] shrink-0 bg-[#F5F7FB] border-r border-[#E5EAF1] flex-col`}
            aria-label="Chat history"
          >
            <div className="p-3 border-b border-[#E5EAF1] bg-white shrink-0">
              <button
                type="button"
                onClick={handleNewChat}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Chat</span>
              </button>
            </div>

            <div className="px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B] shrink-0">
              Chat History
            </div>

            <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
              {isLoadingHistory && conversations.length === 0 ? (
                <p className="px-2 py-3 text-[11px] text-[#64748B]">Loading...</p>
              ) : conversations.length === 0 ? (
                <p className="px-2 py-3 text-[11px] text-[#64748B]">
                  No saved chats yet.
                </p>
              ) : (
                conversations.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => handleSelectConversation(conv)}
                      title={conv.title}
                      className={`w-full text-left flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors border ${
                        isActive
                          ? 'bg-white text-[#1E3A5F] font-semibold border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.05)]'
                          : 'bg-transparent text-[#1F2937] border-transparent hover:bg-white/80 hover:border-[#E5EAF1]'
                      }`}
                    >
                      <MessageSquare
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#3156A5]' : 'text-[#64748B]'
                        }`}
                      />
                      <span className="truncate flex-1">{conv.title}</span>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* Main Chat Pane (existing design preserved) */}
        <div className="flex-1 min-w-0 h-full flex flex-col bg-white">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 bg-[#1E3A5F] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white/12 border border-white/20 flex items-center justify-center text-[#F6C453] shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold tracking-tight truncate">EMS Assistant</h3>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#16845B]/30 text-[#A7F3D0] border border-[#6EE7B7]/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6EE7B7]" />
                  Online
                </span>
              </div>
              <p className="text-[11px] text-white/70 truncate">
                NSRIT Examination Cell Virtual Guide
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => setShowMobileHistory((prev) => !prev)}
                className="sm:hidden p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors"
                title="Chat history"
                aria-label="Toggle chat history"
              >
                <History className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleClearChat}
              className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors"
              title="Clear chat"
              aria-label="Clear chat"
            >
              <RefreshCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors"
              title="Close chat"
              aria-label="Close chat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Context Bar */}
        {activeStudent && (
          <div className="px-4 py-2 bg-[#F5F7FB] border-b border-[#E5EAF1] flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold text-[#1E3A5F] truncate">{activeStudent.name}</span>
              <span className="text-[#3156A5] font-mono">({activeStudent.rollNumber})</span>
            </div>
            <span className="text-[#64748B] shrink-0">
              {activeStudentRequests.length} active request{activeStudentRequests.length !== 1 ? 's' : ''}
            </span>
          </div>
        )}

        {/* Error Banner */}
        {errorMsg && (
          <div className="px-4 py-2 bg-[#DC5454]/10 border-b border-[#DC5454]/25 flex items-center justify-between gap-2 text-[11px] text-[#B83B3B] shrink-0">
            <span className="flex items-center gap-1.5 min-w-0">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{errorMsg}</span>
            </span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="p-0.5 rounded hover:bg-[#DC5454]/15 shrink-0"
              aria-label="Dismiss error"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F5F7FB]">
          {isLoadingConversation && (
            <div className="text-center text-[11px] text-[#64748B] py-4">
              Loading conversation...
            </div>
          )}
          {messages.map((msg) => {
            const isBot = msg.role === 'assistant';
            const isEditing = !isBot && editingMessageId === msg.id;
            const { body: formattedBody, sources } = isBot
              ? extractSourcesAndBody(msg.text)
              : { body: normalizeLatexAndFormatting(msg.text), sources: [] };

            return (
              <div
                key={msg.id}
                className={`group flex gap-2.5 ${isBot ? 'justify-start' : 'justify-end'}`}
              >
                {isBot && (
                  <div className="w-7 h-7 rounded-lg bg-[#1E3A5F] text-[#F6C453] flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                {!isBot && !isEditing && (
                  <button
                    type="button"
                    onClick={() => handleStartEdit(msg)}
                    disabled={isLoading || isLoadingConversation}
                    title="Edit message"
                    aria-label="Edit message"
                    className="self-center p-1.5 rounded-lg text-[#64748B] hover:text-[#1E3A5F] hover:bg-white border border-transparent hover:border-[#E5EAF1] opacity-70 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 focus:opacity-100 disabled:opacity-30 transition-all shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}

                <div
                  className={`${
                    isEditing ? 'w-full max-w-[88%]' : 'max-w-[85%]'
                  } rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    isBot
                      ? 'bg-white text-[#1F2937] border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] rounded-tl-sm'
                      : isEditing
                        ? 'bg-white text-[#1F2937] border-2 border-[#3156A5] shadow-sm'
                        : 'bg-[#3156A5] text-white rounded-tr-sm'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <textarea
                        ref={editTextareaRef}
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            handleCancelEdit();
                          } else if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSaveEdit(msg);
                          }
                        }}
                        rows={Math.min(6, Math.max(2, editDraft.split('\n').length))}
                        aria-label="Edit your message"
                        className="w-full resize-y rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white px-2.5 py-2 text-xs text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
                      />
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#F5F7FB] hover:bg-[#E5EAF1] text-[#1F2937] transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(msg)}
                          disabled={!editDraft.trim() || isLoading}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#3156A5] hover:bg-[#27468A] disabled:opacity-40 text-white transition-colors"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1 font-sans">
                        {formattedBody.split('\n').map((rawLine, idx) => {
                          const line = rawLine.trim();
                          if (!line) return <div key={idx} className="h-1" />;

                          const headingMatch = line.match(/^#{1,3}\s+(.*)$/);
                          const isHeading = Boolean(headingMatch);
                          const bulletMatch = !isHeading ? line.match(/^[-*]\s+(.*)$/) : null;
                          const isBullet = Boolean(bulletMatch);
                          const numberedMatch = !isHeading && !isBullet ? line.match(/^(\d+)[.)]\s+(.*)$/) : null;
                          const isNumbered = Boolean(numberedMatch);
                          const cleanLine = headingMatch
                            ? headingMatch[1]
                            : bulletMatch
                              ? bulletMatch[1]
                              : numberedMatch
                                ? numberedMatch[2]
                                : line;

                          const parts = cleanLine.split(/(\*\*.*?\*\*|\*[^*]+\*|`[^`]+`)/g);
                          const renderedParts = parts.map((part, pIdx) => {
                            if (part.startsWith('**') && part.endsWith('**')) {
                              return (
                                <strong key={pIdx} className={`font-semibold ${isBot ? 'text-[#1E3A5F]' : 'text-white'}`}>
                                  {part.slice(2, -2)}
                                </strong>
                              );
                            }
                            if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
                              return (
                                <em key={pIdx} className={isBot ? 'text-[#64748B]' : 'text-white/80'}>
                                  {part.slice(1, -1)}
                                </em>
                              );
                            }
                            if (part.startsWith('`') && part.endsWith('`')) {
                              return (
                                <code
                                  key={pIdx}
                                  className={`px-1 py-0.5 rounded font-mono text-[11px] ${
                                    isBot ? 'bg-[#F5F7FB] text-[#3156A5] border border-[#E5EAF1]' : 'bg-white/15 text-white'
                                  }`}
                                >
                                  {part.slice(1, -1)}
                                </code>
                              );
                            }
                            return part;
                          });

                          if (isHeading) {
                            return (
                              <p key={idx} className="font-bold text-[#1E3A5F] text-[12.5px] pt-1">
                                {renderedParts}
                              </p>
                            );
                          }
                          if (isBullet) {
                            return (
                              <div key={idx} className="flex items-start gap-1.5 pl-0.5">
                                <span className={`mt-[5px] w-1 h-1 rounded-full shrink-0 ${isBot ? 'bg-[#3156A5]' : 'bg-white/75'}`} />
                                <span className="flex-1">{renderedParts}</span>
                              </div>
                            );
                          }
                          if (isNumbered && numberedMatch) {
                            return (
                              <div key={idx} className="flex items-start gap-1.5 pl-0.5">
                                <span className={`font-semibold shrink-0 ${isBot ? 'text-[#3156A5]' : 'text-white/90'}`}>
                                  {numberedMatch[1]}.
                                </span>
                                <span className="flex-1">{renderedParts}</span>
                              </div>
                            );
                          }
                          return <p key={idx}>{renderedParts}</p>;
                        })}
                      </div>

                      {isBot && sources.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-[#E5EAF1]">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
                            Sources
                          </p>
                          <ul className="space-y-0.5 text-[11px] text-[#64748B]">
                            {sources.map((src, sIdx) => (
                              <li key={sIdx} className="flex items-start gap-1.5">
                                <span className="mt-[5px] w-1 h-1 rounded-full bg-[#94A3B8] shrink-0" />
                                <span className="flex-1">{src}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div
                        className={`text-[10px] mt-1.5 text-right ${
                          isBot ? 'text-[#64748B]' : 'text-white/75'
                        }`}
                      >
                        {msg.timestamp}
                      </div>
                    </>
                  )}
                </div>

                {!isBot && (
                  <div className="w-7 h-7 rounded-lg bg-[#3156A5] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {isLoading && (
            <div className="flex gap-2.5 items-center text-xs text-[#64748B]">
              <div className="w-7 h-7 rounded-lg bg-[#1E3A5F] text-[#F6C453] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-[#E5EAF1] rounded-xl rounded-tl-sm px-3.5 py-2.5 flex items-center gap-1.5 shadow-[0_1px_2px_rgba(30,58,95,0.04)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3156A5] animate-bounce" />
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[#3156A5] animate-bounce"
                  style={{ animationDelay: '0.15s' }}
                />
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[#3156A5] animate-bounce"
                  style={{ animationDelay: '0.3s' }}
                />
                <span className="ml-1.5 text-[11px] text-[#64748B]">Checking records...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts */}
        <div className="px-3.5 py-2 bg-white border-t border-[#E5EAF1] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {quickPrompts.map((prompt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleSend(prompt)}
              className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#F5F7FB] hover:bg-[#EEF2F8] hover:text-[#1E3A5F] text-[#64748B] whitespace-nowrap transition-colors shrink-0 border border-[#E5EAF1]"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="p-3 bg-white border-t border-[#E5EAF1] shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about students, circulars, fees, or status..."
              className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white text-xs text-[#1F2937] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-2.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] disabled:opacity-40 text-white transition-colors shrink-0"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <div className="flex items-center justify-between mt-2 px-0.5 text-[10px] text-[#64748B]">
            <span>NSRIT EMS Assistant</span>
            <span>Room 104 • examcell@nsrit.edu.in</span>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
