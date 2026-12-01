import {
  ArrowRight,
  Bot,
  Lock,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type {
  PublicStudentCard,
  StudentProfile,
  StudyoraDatabase,
} from '../types/studyora';
import { computeStudentStats, getInitials } from '../utils/storage';
import { BrandMark } from './BrandMark';

const AVATAR_TONES = {
  'soft-blue': 'bg-[#EBF2FE] text-[#2955B8]',
  lavender: 'bg-[#F1EDFD] text-[#624FD6]',
  indigo: 'bg-[#EAE9FC] text-[#4B44B8]',
};

interface Level1ProfilesViewProps {
  isAdmin: boolean;
  adminClaimed: boolean;
  publicStudents: PublicStudentCard[];
  database: StudyoraDatabase;
  onSelectStudent: (student: PublicStudentCard) => void;
  onOpenAdminAuth: () => void;
  onOpenAiAssistant: () => void;
  onAddStudent: () => void;
  onEditStudent: (student: StudentProfile) => void;
  onDeleteStudent: (student: StudentProfile) => void;
}

export function Level1ProfilesView({
  isAdmin,
  adminClaimed,
  publicStudents,
  database,
  onSelectStudent,
  onOpenAdminAuth,
  onOpenAiAssistant,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
}: Level1ProfilesViewProps) {
  const displayList = isAdmin ? database.students : publicStudents;

  return (
    <div className="space-y-8">
      {/* Welcome Banner with Studyora Logo */}
      <section className="rounded-2xl border border-[#E2E8F2] bg-gradient-to-br from-white via-[#F7FAFF] to-[#F3F1FC] shadow-[0_2px_14px_rgba(30,41,59,0.04)] p-6 sm:p-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-3">
              <BrandMark className="w-11 h-11 shrink-0" />
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#172033]">
                  Studyora
                </p>
                <p className="text-sm font-medium text-[#3B6FE0]">
                  Your learning, your way.
                </p>
              </div>
            </div>

            <h1 className="pt-2 font-display text-xl sm:text-2xl font-semibold text-[#172033] [text-wrap:balance]">
              {isAdmin
                ? 'Welcome, Olivia. Manage your platform or chat with the AI Assistant.'
                : 'Select your student profile to open your learning space'}
            </h1>
            <p className="text-sm text-[#55637A] leading-relaxed">
              {isAdmin
                ? 'You are signed in as administrator. Select any student profile below, or open the AI Assistant to create subjects, chapters, learning objectives, theory, exercises, and tests automatically.'
                : 'Students sign in to their own profile to access their subjects, chapters, study notes, exercises, and tests. Platform changes are restricted to administrator Olivia.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={onOpenAiAssistant}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium shadow-[0_2px_10px_rgba(59,111,224,0.22)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Bot className="w-4 h-4" />
                  <span>Open AI Assistant</span>
                </button>
                <button
                  type="button"
                  onClick={onAddStudent}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#DCE3F0] bg-white hover:bg-[#F3F1FC] text-sm font-medium text-[#172033] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-[#3B6FE0]" />
                  <span>Add Student</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenAdminAuth}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium shadow-[0_2px_10px_rgba(59,111,224,0.22)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {adminClaimed
                    ? 'Olivia Admin Sign In'
                    : 'Set Up Olivia Admin Access'}
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Student Profiles Grid */}
      <section aria-label="Student Profiles" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#172033]">
              Student Profiles
            </h2>
            <p className="text-xs text-[#55637A] mt-0.5 tabular-nums">
              {displayList.length === 0
                ? 'No student profiles created yet'
                : `${displayList.length} ${
                    displayList.length === 1 ? 'student' : 'students'
                  } registered`}
            </p>
          </div>
        </div>

        {displayList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-[#CBD5E1] p-10 sm:p-12 text-center shadow-[0_2px_10px_rgba(30,41,59,0.02)]">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#EBF2FE] to-[#F1EDFD] text-[#3B6FE0] flex items-center justify-center mx-auto">
              <UserPlus className="w-7 h-7" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-[#172033]">
              {isAdmin
                ? 'Create your first student profile'
                : 'No student profiles yet'}
            </h3>
            <p className="mt-1.5 text-sm text-[#55637A] max-w-md mx-auto leading-relaxed">
              {isAdmin
                ? 'Add a student profile manually or ask the AI Assistant to create a student and build their curriculum.'
                : 'Sign in as administrator Olivia to create student profiles and organize subjects.'}
            </p>
            {isAdmin ? (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onAddStudent}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Student Profile</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAiAssistant}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DCE3F0] bg-white hover:bg-[#F3F1FC] text-sm font-medium text-[#172033] transition-colors cursor-pointer"
                >
                  <Bot className="w-4 h-4 text-[#7464DF]" />
                  <span>Ask AI Assistant</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAdminAuth}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {adminClaimed ? 'Sign In as Olivia' : 'Set Up Olivia Admin'}
                </span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayList.map((student) => {
              const toneClass =
                AVATAR_TONES[student.avatarTone] ?? AVATAR_TONES['soft-blue'];
              const fullStudent = isAdmin
                ? database.students.find((s) => s.id === student.id) ?? null
                : null;
              const stats = isAdmin
                ? computeStudentStats(student.id, database)
                : null;

              return (
                <article
                  key={student.id}
                  className="group bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_2px_10px_rgba(30,41,59,0.03)] hover:shadow-[0_8px_24px_rgba(41,85,184,0.08)] hover:border-[#CBD7EE] transition-all duration-150 p-6 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectStudent({
                            id: student.id,
                            name: student.name,
                            studyLevel: student.studyLevel,
                            avatarTone: student.avatarTone,
                            hasPasscode: Boolean(student.hasPasscode),
                          })
                        }
                        className="flex items-center gap-3.5 text-left min-w-0 cursor-pointer"
                      >
                        <div
                          className={`w-12 h-12 rounded-2xl ${toneClass} flex items-center justify-center font-display font-bold text-base shrink-0`}
                        >
                          {getInitials(student.name)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-semibold text-[#172033] group-hover:text-[#2955B8] transition-colors truncate">
                            {student.name}
                          </h3>
                          <p className="text-xs text-[#55637A] truncate">
                            {student.studyLevel || 'Student'}
                          </p>
                        </div>
                      </button>

                      {isAdmin && fullStudent && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onEditStudent(fullStudent)}
                            aria-label={`Edit ${student.name}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#172033] hover:bg-[#F3F6FC] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteStudent(fullStudent)}
                            aria-label={`Delete ${student.name}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {isAdmin && fullStudent?.goal && (
                      <p className="mt-3.5 text-sm text-[#55637A] line-clamp-2 leading-relaxed">
                        {fullStudent.goal}
                      </p>
                    )}

                    {isAdmin && stats ? (
                      <p className="mt-4 text-xs text-[#55637A] tabular-nums">
                        {stats.subjectsCount}{' '}
                        {stats.subjectsCount === 1 ? 'subject' : 'subjects'}
                        <span aria-hidden="true"> · </span>
                        {stats.chaptersCount}{' '}
                        {stats.chaptersCount === 1 ? 'chapter' : 'chapters'}
                        {stats.averageScore !== null && (
                          <>
                            <span aria-hidden="true"> · </span>
                            {stats.averageScore}% avg score
                          </>
                        )}
                      </p>
                    ) : (
                      <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#55637A]">
                        <Lock className="w-3.5 h-3.5 text-[#3B6FE0]" />
                        <span>
                          {student.hasPasscode
                            ? 'Sign in with your passcode'
                            : 'Set passcode on first sign-in'}
                        </span>
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onSelectStudent({
                        id: student.id,
                        name: student.name,
                        studyLevel: student.studyLevel,
                        avatarTone: student.avatarTone,
                        hasPasscode: Boolean(student.hasPasscode),
                      })
                    }
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F3F6FC] hover:bg-[#3B6FE0] text-[#2955B8] hover:text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    <span>
                      {isAdmin ? 'Open Workspace' : 'Sign In & Study'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
