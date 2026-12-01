import { Bot, ChevronRight, LogOut, ShieldCheck } from 'lucide-react';
import type {
  AuthSession,
  Chapter,
  ChapterActivity,
  LevelRoute,
  StudentProfile,
  Subject,
} from '../types/studyora';
import { getInitials } from '../utils/storage';
import { BrandMark } from './BrandMark';

const AVATAR_TONES = {
  'soft-blue': 'bg-[#EBF2FE] text-[#2955B8]',
  lavender: 'bg-[#F1EDFD] text-[#624FD6]',
  indigo: 'bg-[#EAE9FC] text-[#4B44B8]',
};

interface TopBarProps {
  route: LevelRoute;
  session: AuthSession | null;
  adminClaimed: boolean;
  activeStudent: StudentProfile | null;
  activeSubject: Subject | null;
  activeChapter: Chapter | null;
  activeActivity: ChapterActivity | null;
  onNavigate: (route: LevelRoute) => void;
  onOpenAdminAuth: () => void;
  onOpenAiAssistant: () => void;
  onSignOut: () => void;
}

export function TopBar({
  route,
  session,
  adminClaimed,
  activeStudent,
  activeSubject,
  activeChapter,
  activeActivity,
  onNavigate,
  onOpenAdminAuth,
  onOpenAiAssistant,
  onSignOut,
}: TopBarProps) {
  const isAdmin = session?.role === 'admin';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E2E8F2]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => {
            if (isAdmin) {
              onNavigate({ level: 1 });
            } else if (session?.role === 'student' && session.studentId) {
              onNavigate({ level: 2, studentId: session.studentId });
            } else {
              onNavigate({ level: 1 });
            }
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B6FE0] rounded-lg py-1 pr-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BrandMark className="w-8 h-8 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-[#172033]">
            Studyora
          </span>
        </button>

        {/* Zone 2: Interactive Hierarchy Breadcrumbs */}
        <nav
          aria-label="Study Hierarchy"
          className="hidden md:flex items-center gap-1.5 text-sm text-[#55637A] min-w-0 overflow-hidden"
        >
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate({ level: 1 })}
              className={`px-2 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route.level === 1
                  ? 'font-semibold text-[#2955B8]'
                  : 'hover:text-[#172033]'
              }`}
            >
              Students
            </button>
          )}

          {activeStudent && route.level >= 2 && (
            <>
              {isAdmin && (
                <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
              )}
              <button
                type="button"
                onClick={() =>
                  onNavigate({ level: 2, studentId: activeStudent.id })
                }
                className={`px-2 py-1 rounded-md transition-colors truncate max-w-[150px] cursor-pointer ${
                  route.level === 2
                    ? 'font-semibold text-[#2955B8]'
                    : 'hover:text-[#172033]'
                }`}
              >
                {activeStudent.name}
              </button>
            </>
          )}

          {activeStudent && activeSubject && route.level >= 3 && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    level: 3,
                    studentId: activeStudent.id,
                    subjectId: activeSubject.id,
                  })
                }
                className={`px-2 py-1 rounded-md transition-colors truncate max-w-[150px] cursor-pointer ${
                  route.level === 3
                    ? 'font-semibold text-[#2955B8]'
                    : 'hover:text-[#172033]'
                }`}
              >
                {activeSubject.name}
              </button>
            </>
          )}

          {activeStudent && activeSubject && activeChapter && route.level >= 4 && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    level: 4,
                    studentId: activeStudent.id,
                    subjectId: activeSubject.id,
                    chapterId: activeChapter.id,
                    tab: route.level === 4 ? route.tab : 'exercises',
                  })
                }
                className={`px-2 py-1 rounded-md transition-colors truncate max-w-[150px] cursor-pointer ${
                  route.level === 4
                    ? 'font-semibold text-[#2955B8]'
                    : 'hover:text-[#172033]'
                }`}
              >
                {activeChapter.title}
              </button>
            </>
          )}

          {activeActivity && route.level === 5 && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
              <span className="px-2 py-1 font-semibold text-[#2955B8] truncate max-w-[150px]">
                {activeActivity.title}
              </span>
            </>
          )}
        </nav>

        {/* Zone 3: Admin AI Assistant / Session Control */}
        <div className="flex items-center gap-2.5 shrink-0">
          {isAdmin ? (
            <>
              <button
                type="button"
                onClick={onOpenAiAssistant}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-xs sm:text-sm font-medium shadow-[0_2px_8px_rgba(59,111,224,0.22)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bot className="w-4 h-4 shrink-0" />
                <span>AI Assistant</span>
              </button>

              <button
                type="button"
                onClick={onSignOut}
                title="Sign out of Olivia Administrator"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E8F2] bg-white hover:bg-[#FAFBFD] text-xs font-medium text-[#55637A] hover:text-[#172033] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : session?.role === 'student' ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] hover:bg-[#F3F1FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Sign out"
            >
              <span
                className={`w-7 h-7 rounded-lg ${
                  activeStudent
                    ? AVATAR_TONES[activeStudent.avatarTone]
                    : AVATAR_TONES['soft-blue']
                } flex items-center justify-center font-display text-xs font-bold shrink-0`}
              >
                {getInitials(session.displayName)}
              </span>
              <span className="text-xs font-medium text-[#172033] max-w-[100px] truncate">
                {session.displayName}
              </span>
              <LogOut className="w-3.5 h-3.5 text-[#55637A] shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAdminAuth}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE3F0] bg-white hover:bg-[#F5F8FF] text-xs sm:text-sm font-medium text-[#2955B8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {adminClaimed ? 'Olivia Admin Sign In' : 'Setup Olivia Admin'}
              </span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
