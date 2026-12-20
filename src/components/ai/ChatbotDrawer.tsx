import React, { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, RefreshCcw, User } from 'lucide-react';
import { StudentProfile, ServiceRequest, ChatMessage, NoticeItem } from '../../types';
import { NSRIT_NOTICES } from '../../data/servicesData';
import { DataStore } from '../../services/store';
import { answerQueryDeterministically } from '../../utils/emsKnowledge';

interface ChatbotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  student?: StudentProfile | null;
  studentRequests?: ServiceRequest[];
  students?: StudentProfile[];
  notices?: NoticeItem[];
}

export const ChatbotDrawer: React.FC<ChatbotDrawerProps> = ({
  isOpen,
  onClose,
  student,
  studentRequests = [],
  students: propStudents,
  notices: propNotices,
}) => {
  const activeStudents = propStudents && propStudents.length > 0 ? propStudents : DataStore.getStudents();
  const activeNotices = propNotices && propNotices.length > 0 ? propNotices : NSRIT_NOTICES;

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-1',
      role: 'assistant',
      text: `Hi ${
        student ? student.name.split(' ')[0] : 'there'
      }! I am the **NSRIT EMS Assistant** (${activeNotices.length} circulars • ${activeStudents.length} students).\n\nAsk me about:\n- Exam dates, fees & deadlines\n- Student roll no, CGPA & toppers\n- Certificate services & request status`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
      scrollToBottom();
    }
  }, [isOpen, messages]);

  const quickPrompts = [
    'What are the latest circulars & exam fees?',
    'Branch-wise student summary & toppers',
    '5th Sem Regular AR23 last date & fee',
    '7th Sem Supplementary 2022 batch details',
    'Students with CGPA above 9.0',
    studentRequests.length > 0
      ? 'What is the status of my active request?'
      : 'What documents are needed for 7th Sem Regular?',
  ];

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    setErrorMsg(null);

    // Prepare student context for server
    const studentContext = student
      ? {
          name: student.name,
          rollNumber: student.rollNumber,
          branch: student.branch,
          year: student.year,
          regulation: student.regulation,
          requests: studentRequests.map((r) => ({
            id: r.id,
            serviceName: r.serviceName,
            status: r.status,
            submittedAt: r.submittedAt,
            updatedAt: r.updatedAt,
            certificateNumber: r.certificateNumber || 'Pending',
            remarks: r.remarks || 'No remarks',
          })),
        }
      : null;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          studentContext,
          notices: activeNotices,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Server returned an error');
      }

      const data = await res.json();
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'I could not retrieve an answer. Please reach out to the Examination Cell.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      console.warn('Chat service call failed, providing fail-safe answer:', err);
      const fallbackText = getSmartFallbackResponse(text, student, studentRequests);
      const fallbackMsg: ChatMessage = {
        id: `bot-fallback-${Date.now()}`,
        role: 'assistant',
        text: fallbackText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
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
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        text: `Chat history cleared. How can I help you with NSRIT examination services?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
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
        className="w-full sm:w-[440px] h-full bg-white shadow-2xl flex flex-col border-l border-[#E5EAF1]"
        role="dialog"
        aria-label="EMS Assistant Chat"
      >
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
        {student && (
          <div className="px-4 py-2 bg-[#F5F7FB] border-b border-[#E5EAF1] flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold text-[#1E3A5F] truncate">{student.name}</span>
              <span className="text-[#3156A5] font-mono">({student.rollNumber})</span>
            </div>
            <span className="text-[#64748B] shrink-0">
              {studentRequests.length} active request{studentRequests.length !== 1 ? 's' : ''}
            </span>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F5F7FB]">
          {messages.map((msg) => {
            const isBot = msg.role === 'assistant';
            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${isBot ? 'justify-start' : 'justify-end'}`}
              >
                {isBot && (
                  <div className="w-7 h-7 rounded-lg bg-[#1E3A5F] text-[#F6C453] flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    isBot
                      ? 'bg-white text-[#1F2937] border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] rounded-tl-sm'
                      : 'bg-[#3156A5] text-white rounded-tr-sm'
                  }`}
                >
                  <div className="space-y-1 font-sans">
                    {msg.text.split('\n').map((rawLine, idx) => {
                      const line = rawLine.trim();
                      if (!line) return <div key={idx} className="h-1" />;

                      const headingMatch = line.match(/^#{1,3}\s+(.*)$/);
                      const isHeading = Boolean(headingMatch);
                      const bulletMatch = !isHeading ? line.match(/^[-*]\s+(.*)$/) : null;
                      const isBullet = Boolean(bulletMatch);
                      const cleanLine = headingMatch
                        ? headingMatch[1]
                        : bulletMatch
                          ? bulletMatch[1]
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
                      return <p key={idx}>{renderedParts}</p>;
                    })}
                  </div>
                  <div
                    className={`text-[10px] mt-1.5 text-right ${
                      isBot ? 'text-[#64748B]' : 'text-white/75'
                    }`}
                  >
                    {msg.timestamp}
                  </div>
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
  );
};
