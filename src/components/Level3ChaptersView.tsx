import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Layers,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Chapter, StudyoraDatabase, Subject } from '../types/studyora';
import { computeChapterStats, computeSubjectStats } from '../utils/storage';
import { getSubjectIcon, SUBJECT_THEMES } from '../utils/themes';

interface Level3ChaptersViewProps {
  isAdmin: boolean;
  subject: Subject;
  database: StudyoraDatabase;
  onBackToSubjects: () => void;
  onEditSubject: () => void;
  onSelectChapter: (chapterId: string) => void;
  onAddChapter: () => void;
  onEditChapter: (chapter: Chapter) => void;
  onDeleteChapter: (chapter: Chapter) => void;
  onMoveChapter: (chapterId: string, direction: 'up' | 'down') => void;
}

export function Level3ChaptersView({
  isAdmin,
  subject,
  database,
  onBackToSubjects,
  onEditSubject,
  onSelectChapter,
  onAddChapter,
  onEditChapter,
  onDeleteChapter,
  onMoveChapter,
}: Level3ChaptersViewProps) {
  const theme = SUBJECT_THEMES[subject.color] ?? SUBJECT_THEMES['soft-blue'];
  const Icon = getSubjectIcon(subject.icon);
  const subjectStats = computeSubjectStats(subject.id, database);

  const chapters = database.chapters
    .filter((c) => c.subjectId === subject.id)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-6">
      {/* Level Back & Primary Action */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToSubjects}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#55637A] hover:text-[#172033] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Subjects</span>
        </button>

        {isAdmin && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onEditSubject}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F2] bg-white hover:bg-[#FAFBFD] text-xs font-medium text-[#172033] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Subject</span>
            </button>
            <button
              type="button"
              onClick={onAddChapter}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium shadow-[0_2px_8px_rgba(59,111,224,0.2)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Chapter</span>
            </button>
          </div>
        )}
      </div>

      {/* Subject Banner */}
      <section className="rounded-2xl border border-[#E2E8F2] bg-white shadow-[0_2px_12px_rgba(30,41,59,0.03)] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div
              className={`w-14 h-14 rounded-2xl ${theme.iconBg} ${theme.iconText} flex items-center justify-center shrink-0`}
            >
              <Icon className="w-7 h-7" />
            </div>
            <div>
              {subject.code && (
                <p className="text-xs font-medium text-[#55637A] mb-1">
                  {subject.code}
                </p>
              )}
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#172033]">
                {subject.name}
              </h1>
              <p className="mt-1.5 text-sm text-[#55637A] max-w-[65ch] leading-relaxed">
                {subject.description ||
                  'Select a chapter below to open its exercises, tests, study notes, and vocabulary lists.'}
              </p>
            </div>
          </div>

          <div className="lg:w-72 shrink-0 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#55637A]">Subject progress</span>
              <span className="font-mono font-semibold text-[#172033] tabular-nums">
                {subjectStats.completionPercent}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#EEF2F8] overflow-hidden">
              <div
                className={`h-full rounded-full ${theme.progressFill} transition-all duration-300`}
                style={{ width: `${subjectStats.completionPercent}%` }}
              />
            </div>
            <p className="text-xs text-[#55637A] tabular-nums">
              {chapters.length} {chapters.length === 1 ? 'chapter' : 'chapters'}
              <span aria-hidden="true"> · </span>
              {subjectStats.activitiesCompleted}/{subjectStats.activitiesTotal}{' '}
              activities done
              {subjectStats.averageScore !== null && (
                <>
                  <span aria-hidden="true"> · </span>
                  {subjectStats.averageScore}% avg
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Chapters Section */}
      <section aria-label="Chapters" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#172033]">
              Chapters
            </h2>
            <p className="text-xs text-[#55637A] mt-0.5">
              Click a chapter to view its exercises, tests, study notes, and vocabulary.
            </p>
          </div>
        </div>

        {chapters.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-[#CBD5E1] p-12 text-center shadow-[0_2px_10px_rgba(30,41,59,0.02)]">
            <div className="w-14 h-14 rounded-2xl bg-[#F1EDFD] text-[#7464DF] flex items-center justify-center mx-auto">
              <Layers className="w-7 h-7" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-[#172033]">
              No chapters in {subject.name} yet
            </h3>
            <p className="mt-1.5 text-sm text-[#55637A] max-w-md mx-auto leading-relaxed">
              {isAdmin
                ? `Break ${subject.name} down into chapters or ask the AI Assistant to create chapters with learning objectives, theory, exercises, and tests.`
                : `Chapters for ${subject.name} will appear here once Olivia adds them.`}
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={onAddChapter}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Chapter</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {chapters.map((chapter, idx) => {
              const cStats = computeChapterStats(chapter.id, database);
              return (
                <article
                  key={chapter.id}
                  className="group bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_2px_10px_rgba(30,41,59,0.03)] hover:shadow-[0_6px_20px_rgba(41,85,184,0.07)] hover:border-[#CBD7EE] transition-all duration-150 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <button
                    type="button"
                    onClick={() => onSelectChapter(chapter.id)}
                    className="flex items-start gap-4 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <div
                      className={`w-11 h-11 rounded-xl ${theme.iconBg} ${theme.iconText} flex items-center justify-center font-mono text-sm font-semibold shrink-0 tabular-nums`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-lg font-semibold text-[#172033] group-hover:text-[#2955B8] transition-colors truncate">
                        {chapter.title}
                      </h3>
                      {chapter.description && (
                        <p className="mt-1 text-sm text-[#55637A] line-clamp-1">
                          {chapter.description}
                        </p>
                      )}
                      <p className="mt-2 text-xs text-[#55637A] tabular-nums">
                        {chapter.learningObjectives.length > 0 && (
                          <>
                            {chapter.learningObjectives.length}{' '}
                            {chapter.learningObjectives.length === 1
                              ? 'objective'
                              : 'objectives'}
                            <span aria-hidden="true"> · </span>
                          </>
                        )}
                        {cStats.exercisesCount}{' '}
                        {cStats.exercisesCount === 1 ? 'exercise' : 'exercises'}
                        <span aria-hidden="true"> · </span>
                        {cStats.testsCount}{' '}
                        {cStats.testsCount === 1 ? 'test' : 'tests'}
                        <span aria-hidden="true"> · </span>
                        {cStats.notesCount}{' '}
                        {cStats.notesCount === 1 ? 'note' : 'notes'}
                        <span aria-hidden="true"> · </span>
                        {cStats.vocabCount} vocab
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                    <div className="flex items-center gap-2.5 w-32">
                      <div className="flex-1 h-2 rounded-full bg-[#EEF2F8] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${theme.progressFill}`}
                          style={{ width: `${cStats.completionPercent}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs font-medium text-[#172033] w-9 text-right tabular-nums">
                        {cStats.completionPercent}%
                      </span>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onMoveChapter(chapter.id, 'up')}
                          disabled={idx === 0}
                          aria-label={`Move ${chapter.title} up`}
                          title="Move up"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#172033] hover:bg-[#F3F6FC] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveChapter(chapter.id, 'down')}
                          disabled={idx === chapters.length - 1}
                          aria-label={`Move ${chapter.title} down`}
                          title="Move down"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#172033] hover:bg-[#F3F6FC] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditChapter(chapter)}
                          aria-label={`Edit ${chapter.title}`}
                          title="Edit chapter"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#172033] hover:bg-[#F3F6FC] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteChapter(chapter)}
                          aria-label={`Delete ${chapter.title}`}
                          title="Delete chapter"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectChapter(chapter.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#F3F6FC] hover:bg-[#3B6FE0] text-[#2955B8] hover:text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
