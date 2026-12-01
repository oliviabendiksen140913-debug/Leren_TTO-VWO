import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Cpu,
  Loader2,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type {
  AiExecutedAction,
  Chapter,
  ChatMessage,
  LevelRoute,
  StudentProfile,
  Subject,
} from '../types/studyora';

export type BrowserAiStatus =
  | 'checking'
  | 'idle'
  | 'loading'
  | 'ready'
  | 'unsupported';

interface AiAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  aiConfigured: boolean;
  aiProvider: string;
  browserAiStatus: BrowserAiStatus;
  browserAiProgress: { text: string; percent: number };
  browserAiReason: string;
  onEnableBrowserAi: () => void;
  messages: ChatMessage[];
  loading: boolean;
  error: string;
  activeStudent: StudentProfile | null;
  activeSubject: Subject | null;
  activeChapter: Chapter | null;
  onSendMessage: (text: string) => void;
  onClearChat: () => void;
  onNavigateFromAction: (route: LevelRoute) => void;
}

const STARTER_PROMPTS = [
  'Add a chapter to German called Chapter 4. I need to learn the cases, prepositions and personal pronouns.',
  'Add a new subject called Biology.',
  'Make 15 practice questions about this chapter.',
  'Create a test covering everything in this chapter.',
];

export function AiAssistantDrawer({
  open,
  onClose,
  aiConfigured,
  aiProvider,
  browserAiStatus,
  browserAiProgress,
  browserAiReason,
  onEnableBrowserAi,
  messages,
  loading,
  error,
  activeStudent,
  activeSubject,
  activeChapter,
  onSendMessage,
  onClearChat,
  onNavigateFromAction,
}: AiAssistantDrawerProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages, loading]);

  if (!open) return null;

  const aiUnavailable = !aiConfigured && browserAiStatus === 'unsupported';
  const busy = loading || browserAiStatus === 'loading';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || busy || aiUnavailable) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const handleActionClick = (action: AiExecutedAction) => {
    if (action.studentId && action.subjectId && action.chapterId) {
      onNavigateFromAction({
        level: 4,
        studentId: action.studentId,
        subjectId: action.subjectId,
        chapterId: action.chapterId,
        tab:
          action.tool === 'create_practice_test'
            ? 'tests'
            : action.tool === 'add_study_note'
              ? 'notes'
              : action.tool === 'add_vocabulary_items'
                ? 'vocabulary'
                : 'exercises',
      });
      return;
    }
    if (action.studentId && action.subjectId) {
      onNavigateFromAction({
        level: 3,
        studentId: action.studentId,
        subjectId: action.subjectId,
      });
      return;
    }
    if (action.studentId) {
      onNavigateFromAction({
        level: 2,
        studentId: action.studentId,
      });
    }
  };

  const contextParts: string[] = [];
  if (activeStudent) contextParts.push(activeStudent.name);
  if (activeSubject) contextParts.push(activeSubject.name);
  if (activeChapter) contextParts.push(activeChapter.title);

  const statusSubtitle =
    contextParts.length > 0
      ? `Context: ${contextParts.join(' · ')}`
      : aiConfigured
        ? `Free Cloud AI · ${aiProvider}`
        : browserAiStatus === 'ready'
          ? 'Browser AI Ready · Qwen2.5-1.5B (No Sign-Up)'
          : browserAiStatus === 'loading'
            ? `Loading Browser AI (${browserAiProgress.percent}%)`
            : browserAiStatus === 'unsupported'
              ? 'Free AI setup needed · Olivia Admin'
              : 'Free Browser AI available · No Sign-Up';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#172033]/30 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-assistant-title"
    >
      <div className="w-full max-w-xl bg-white h-full border-l border-[#E2E8F2] shadow-[-12px_0_40px_rgba(23,32,51,0.14)] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E2E8F2] bg-gradient-to-r from-[#F7FAFF] to-[#F4F2FC] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#3B6FE0] text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="ai-assistant-title"
                className="font-display text-base font-semibold text-[#172033]"
              >
                Studyora AI Assistant
              </h2>
              <p className="text-xs text-[#55637A] truncate">{statusSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={onClearChat}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#55637A] hover:bg-white hover:text-[#172033] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Assistant"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#55637A] hover:bg-white hover:text-[#172033] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-[#FAFBFD]">
          {!aiConfigured && (
            <div
              className={`rounded-2xl border p-4 space-y-2.5 text-xs leading-relaxed ${
                browserAiStatus === 'unsupported'
                  ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                  : 'border-[#DCE7FC] bg-[#F5F8FF] text-[#1E3A8A]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-semibold flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {browserAiStatus === 'ready'
                        ? 'Browser AI Ready (No Sign-Up · No Address)'
                        : browserAiStatus === 'unsupported'
                          ? 'Browser AI Unavailable on This Device'
                          : 'Free Browser AI (No Sign-Up · No Card · No Address)'}
                    </span>
                  </p>
                  {browserAiStatus === 'checking' && (
                    <p className="text-[#55637A]">
                      Checking browser WebGPU support...
                    </p>
                  )}
                  {browserAiStatus === 'idle' && (
                    <p className="text-[#334155]">
                      Run Studyora AI directly inside your browser via WebGPU—no account, no credit card, and no address needed. First load caches ~1.6 GB locally in your browser.
                    </p>
                  )}
                  {browserAiStatus === 'loading' && (
                    <p className="text-[#334155]">
                      {browserAiProgress.text || 'Downloading and initializing local Browser AI...'}
                    </p>
                  )}
                  {browserAiStatus === 'ready' && (
                    <p className="text-[#334155]">
                      Qwen2.5-1.5B is running locally in your browser. All created subjects, chapters, notes, exercises, and tests save directly to Studyora&rsquo;s database.
                    </p>
                  )}
                  {browserAiStatus === 'unsupported' && (
                    <p>
                      {browserAiReason ||
                        'WebGPU is not available in this browser or device.'}
                    </p>
                  )}
                </div>

                {browserAiStatus === 'idle' && (
                  <button
                    type="button"
                    onClick={onEnableBrowserAi}
                    className="px-3 py-1.5 rounded-lg bg-[#3B6FE0] hover:bg-[#2955B8] text-white font-medium shrink-0 cursor-pointer"
                  >
                    Load Browser AI
                  </button>
                )}
              </div>

              {browserAiStatus === 'loading' && (
                <div className="space-y-1">
                  <div className="w-full h-2 rounded-full bg-[#DCE7FC] overflow-hidden">
                    <div
                      className="h-full bg-[#3B6FE0] transition-all duration-300"
                      style={{ width: `${browserAiProgress.percent}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-[#2955B8]">
                    {browserAiProgress.percent}% complete
                  </p>
                </div>
              )}

              <p
                className={`text-[11px] pt-1 border-t ${
                  browserAiStatus === 'unsupported'
                    ? 'border-[#FDE68A]/80 text-[#78350F]'
                    : 'border-[#DCE7FC] text-[#55637A]'
                }`}
              >
                Optional faster cloud AI (70B model, no browser download):{' '}
                <span className="font-mono font-medium">console.groq.com</span>{' '}
                or{' '}
                <span className="font-mono font-medium">openrouter.ai</span>{' '}
                require only email or Google/GitHub sign-in—no street address and no payment details—and work via{' '}
                <span className="font-mono font-medium">GROQ_API_KEY</span> or{' '}
                <span className="font-mono font-medium">OPENROUTER_API_KEY</span>{' '}
                in <span className="font-semibold">Settings &gt; Secrets</span>.
              </p>
            </div>
          )}

          {messages.length === 0 ? (
            <div className="space-y-5 pt-2">
              <div className="rounded-2xl border border-[#E2E8F2] bg-white p-5 space-y-2">
                <p className="font-display text-sm font-semibold text-[#172033]">
                  Manage your entire learning platform in chat
                </p>
                <p className="text-xs text-[#55637A] leading-relaxed">
                  Tell me what to build, update, or organize for any school subject. I create subjects, chapters, learning objectives, theory notes, vocabulary lists, interactive exercises, and practice tests directly in the database.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#55637A]">
                  Try asking:
                </p>
                <div className="space-y-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={busy || aiUnavailable}
                      onClick={() => onSendMessage(prompt)}
                      className="w-full text-left px-4 py-3 rounded-xl border border-[#E2E8F2] bg-white hover:border-[#3B6FE0] hover:bg-[#F5F8FF] disabled:opacity-50 disabled:cursor-not-allowed text-xs text-[#172033] leading-relaxed transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#3B6FE0] text-white'
                      : 'bg-white border border-[#E2E8F2] text-[#172033] shadow-[0_1px_6px_rgba(30,41,59,0.03)]'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.actions && msg.actions.length > 0 && (
                  <div className="mt-2 max-w-[90%] w-full rounded-xl border border-[#DCE7FC] bg-[#F5F8FF] p-3 space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#2955B8]">
                      Saved to database ({msg.actions.length})
                    </p>
                    <div className="space-y-1">
                      {msg.actions.map((act, idx) => {
                        const canJump = Boolean(act.studentId);
                        return (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 text-xs text-[#1E3A8A]"
                          >
                            <span className="inline-flex items-center gap-1.5 min-w-0">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                              <span className="truncate">{act.summary}</span>
                            </span>
                            {canJump && (
                              <button
                                type="button"
                                onClick={() => handleActionClick(act)}
                                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#3B6FE0] hover:underline shrink-0 cursor-pointer"
                              >
                                <span>Open</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-start">
              <div className="rounded-2xl border border-[#E2E8F2] bg-white px-4 py-3 flex items-center gap-2.5 text-xs text-[#55637A]">
                <Loader2 className="w-4 h-4 text-[#3B6FE0] animate-spin" />
                <span>
                  {browserAiStatus === 'loading'
                    ? `Loading local Browser AI (${browserAiProgress.percent}%)...`
                    : 'Working on database updates...'}
                </span>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#DC2626]"
            >
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-[#E2E8F2] bg-white shrink-0"
        >
          <div className="flex items-end gap-2.5">
            <textarea
              rows={2}
              value={input}
              disabled={aiUnavailable}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder={
                aiUnavailable
                  ? 'Browser AI requires WebGPU or a free GROQ_API_KEY / OPENROUTER_API_KEY...'
                  : 'Ask Studyora AI to add subjects, chapters, objectives, theory, exercises, or tests...'
              }
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0] disabled:opacity-60 disabled:cursor-not-allowed resize-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || busy || aiUnavailable}
              aria-label="Send message"
              className="h-11 px-4 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] disabled:opacity-45 disabled:cursor-not-allowed text-white inline-flex items-center justify-center gap-1.5 text-sm font-medium transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
