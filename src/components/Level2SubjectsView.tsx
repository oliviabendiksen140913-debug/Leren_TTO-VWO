import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  StudentProfile,
  StudyoraDatabase,
  Subject,
} from '../types/studyora';
import { computeSubjectStats, getInitials } from '../utils/storage';
import { getSubjectIcon, SUBJECT_THEMES } from '../utils/themes';

const AVATAR_TONES = {
  'soft-blue': 'bg-[#EBF2FE] text-[#2955B8]',
  lavender: 'bg-[#F1EDFD] text-[#624FD6]',
  indigo: 'bg-[#EAE9FC] text-[#4B44B8]',
};

interface Level2SubjectsViewProps {
  isAdmin: boolean;
  student: StudentProfile;
  database: StudyoraDatabase;
  onBackToProfiles: () => void;
  onSelectSubject: (subjectId: string) => void;
  onAddSubject: () => void;
  onEditSubject: (subject: Subject) => void;
  onDeleteSubject: (subject: Subject) => void;
}

export function Level2SubjectsView({
  isAdmin,
  student,
  database,
  onBackToProfiles,
  onSelectSubject,
  onAddSubject,
  onEditSubject,
  onDeleteSubject,
}: Level2SubjectsViewProps) {
  const [search, setSearch] = useState('');

  const studentSubjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return database.subjects
      .filter((s) => s.studentId === student.id)
      .filter((s) => {
        if (!query) return true;
        return (
          s.name.toLowerCase().includes(query) ||
          s.code.toLowerCase().includes(query) ||
          s.description.toLowerCase().includes(query)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
  }, [database.subjects, student.id, search]);

  const totalStudentSubjects = database.subjects.filter(
    (s) => s.studentId === student.id,
  ).length;

  return (
    <div className="space-y-6">
      {/* Level Back Navigation */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToProfiles}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#55637A] hover:text-[#172033] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            {isAdmin
              ? 'Back to Student Profiles'
              : 'Sign Out & Switch Profile'}
          </span>
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={onAddSubject}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium shadow-[0_2px_8px_rgba(59,111,224,0.2)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Subject</span>
          </button>
        )}
      </div>

      {/* Student Workspace Header */}
      <section className="rounded-2xl border border-[#E2E8F2] bg-gradient-to-br from-white via-[#F7FAFF] to-[#F3F1FC] shadow-[0_2px_12px_rgba(30,41,59,0.03)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div
            className={`w-14 h-14 rounded-2xl ${AVATAR_TONES[student.avatarTone]} flex items-center justify-center font-display font-bold text-lg shrink-0`}
          >
            {getInitials(student.name)}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#3B6FE0]">
              {student.studyLevel || 'Student Workspace'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] truncate">
              {student.name}&rsquo;s Subjects
            </h1>
            {student.goal && (
              <p className="mt-1 text-sm text-[#55637A] truncate">
                {student.goal}
              </p>
            )}
          </div>
        </div>

        {totalStudentSubjects > 0 && (
          <div className="relative shrink-0">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subjects..."
              aria-label="Search subjects"
              className="w-full sm:w-60 pl-9 pr-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-white text-sm text-[#172033] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
            />
          </div>
        )}
      </section>

      {/* Subjects Grid */}
      {totalStudentSubjects === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-[#CBD5E1] p-12 text-center shadow-[0_2px_10px_rgba(30,41,59,0.02)]">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#EBF2FE] to-[#F1EDFD] text-[#3B6FE0] flex items-center justify-center mx-auto">
            <BookOpen className="w-7 h-7" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-[#172033]">
            No subjects added for {student.name} yet
          </h2>
          <p className="mt-1.5 text-sm text-[#55637A] max-w-md mx-auto leading-relaxed">
            {isAdmin
              ? 'Add school subjects manually or ask the AI Assistant to create them with chapters, theory, exercises, and tests.'
              : 'Your subjects will appear here once Olivia adds them to your learning space.'}
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={onAddSubject}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Subject</span>
            </button>
          )}
        </div>
      ) : studentSubjects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F2] p-10 text-center">
          <p className="text-sm font-medium text-[#172033]">
            No subjects match &ldquo;{search}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setSearch('')}
            className="mt-2 text-xs font-medium text-[#3B6FE0] hover:underline cursor-pointer"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {studentSubjects.map((subject) => {
            const stats = computeSubjectStats(subject.id, database);
            const theme =
              SUBJECT_THEMES[subject.color] ?? SUBJECT_THEMES['soft-blue'];
            const Icon = getSubjectIcon(subject.icon);

            return (
              <article
                key={subject.id}
                className="group bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_2px_10px_rgba(30,41,59,0.03)] hover:shadow-[0_8px_24px_rgba(41,85,184,0.08)] hover:border-[#CBD7EE] transition-all duration-150 p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectSubject(subject.id)}
                      aria-label={`Open ${subject.name} chapters`}
                      className={`w-12 h-12 rounded-xl ${theme.iconBg} ${theme.iconText} flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-[1.03] cursor-pointer`}
                    >
                      <Icon className="w-6 h-6" />
                    </button>

                    {isAdmin && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditSubject(subject)}
                          aria-label={`Edit ${subject.name}`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#172033] hover:bg-[#F3F6FC] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSubject(subject)}
                          aria-label={`Delete ${subject.name}`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectSubject(subject.id)}
                    className="mt-4 block w-full text-left cursor-pointer"
                  >
                    {subject.code && (
                      <p className="text-xs font-medium text-[#55637A] mb-1 truncate">
                        {subject.code}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-semibold text-[#172033] group-hover:text-[#2955B8] transition-colors truncate">
                        {subject.name}
                      </h2>
                      <ArrowUpRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#3B6FE0] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                    <p className="mt-1.5 text-sm text-[#55637A] line-clamp-2 min-h-[40px] leading-relaxed">
                      {subject.description ||
                        'Open this subject to create chapters and study materials.'}
                    </p>
                  </button>
                </div>

                <div className="pt-4 border-t border-[#EEF2F8] space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#55637A] tabular-nums">
                    <span>
                      {stats.chaptersCount}{' '}
                      {stats.chaptersCount === 1 ? 'chapter' : 'chapters'}
                      <span aria-hidden="true"> · </span>
                      {stats.activitiesTotal}{' '}
                      {stats.activitiesTotal === 1 ? 'activity' : 'activities'}
                    </span>
                    <span className="font-mono font-medium text-[#172033]">
                      {stats.completionPercent}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EEF2F8] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${theme.progressFill} transition-all duration-300`}
                      style={{ width: `${stats.completionPercent}%` }}
                    />
                  </div>
                  {stats.averageScore !== null && (
                    <p className="text-xs text-[#55637A] tabular-nums">
                      Average score:{' '}
                      <span className="font-semibold text-[#172033]">
                        {stats.averageScore}%
                      </span>
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
