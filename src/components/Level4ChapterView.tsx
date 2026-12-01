import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  FileText,
  Languages,
  Pencil,
  Play,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import {
  ActivityKind,
  ActivityResult,
  Chapter,
  ChapterActivity,
  StudyNote,
  StudyoraDatabase,
  Subject,
  VocabItem,
} from '../types/studyora';
import {
  computeChapterStats,
  formatDuration,
  formatShortDate,
} from '../utils/storage';
import { SUBJECT_THEMES } from '../utils/themes';

interface Level4ChapterViewProps {
  isAdmin: boolean;
  subject: Subject;
  chapter: Chapter;
  database: StudyoraDatabase;
  activeTab: 'exercises' | 'tests' | 'notes' | 'vocabulary';
  onTabChange: (tab: 'exercises' | 'tests' | 'notes' | 'vocabulary') => void;
  onBackToChapters: () => void;
  onEditChapter: () => void;
  onAddActivity: (kind: ActivityKind) => void;
  onEditActivity: (activity: ChapterActivity) => void;
  onDeleteActivity: (activity: ChapterActivity) => void;
  onMoveActivity: (activityId: string, direction: 'up' | 'down') => void;
  onOpenActivity: (activity: ChapterActivity, result?: ActivityResult) => void;
  onAddNote: () => void;
  onEditNote: (note: StudyNote) => void;
  onDeleteNote: (note: StudyNote) => void;
  onToggleNoteReviewed: (noteId: string) => void;
  onAddVocab: () => void;
  onEditVocab: (vocab: VocabItem) => void;
  onDeleteVocab: (vocab: VocabItem) => void;
  onToggleVocabMastered: (vocabId: string) => void;
}

export function Level4ChapterView({
  isAdmin,
  subject,
  chapter,
  database,
  activeTab,
  onTabChange,
  onBackToChapters,
  onEditChapter,
  onAddActivity,
  onEditActivity,
  onDeleteActivity,
  onMoveActivity,
  onOpenActivity,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onToggleNoteReviewed,
  onAddVocab,
  onEditVocab,
  onDeleteVocab,
  onToggleVocabMastered,
}: Level4ChapterViewProps) {
  const theme = SUBJECT_THEMES[subject.color] ?? SUBJECT_THEMES['soft-blue'];
  const stats = computeChapterStats(chapter.id, database);

  const exercises = database.activities
    .filter((a) => a.chapterId === chapter.id && a.kind === 'exercise')
    .sort((a, b) => a.order - b.order);

  const tests = database.activities
    .filter((a) => a.chapterId === chapter.id && a.kind === 'test')
    .sort((a, b) => a.order - b.order);

  const notes = database.notes.filter((n) => n.chapterId === chapter.id);
  const vocabList = database.vocabulary.filter((v) => v.chapterId === chapter.id);

  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(
    notes[0]?.id ?? null,
  );
  const [hideDefinitions, setHideDefinitions] = useState(false);
  const [revealedVocabIds, setRevealedVocabIds] = useState<
    Record<string, boolean>
  >({});

  const renderActivityList = (items: ChapterActivity[], kind: ActivityKind) => {
    const labelSingular = kind === 'test' ? 'Test' : 'Practice Exercise';

    if (items.length === 0) {
      return (
        <div className="bg-white rounded-2xl border border-dashed border-[#CBD5E1] p-10 text-center">
          <div
            className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
              kind === 'test'
                ? 'bg-[#F1EDFD] text-[#7464DF]'
                : 'bg-[#EBF2FE] text-[#3B6FE0]'
            }`}
          >
            {kind === 'test' ? (
              <BookOpen className="w-6 h-6" />
            ) : (
              <ClipboardList className="w-6 h-6" />
            )}
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-[#172033]">
            No {kind === 'test' ? 'tests' : 'practice exercises'} in this chapter yet
          </h2>
          <p className="mt-1 text-sm text-[#55637A] max-w-md mx-auto">
            {isAdmin
              ? `Create multiple-choice or open-answer questions manually or ask the AI Assistant to build them for ${chapter.title}.`
              : `No ${kind === 'test' ? 'tests' : 'practice exercises'} have been added to ${chapter.title} yet.`}
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onAddActivity(kind)}
              className={`mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-medium transition-colors cursor-pointer ${
                kind === 'test'
                  ? 'bg-[#7464DF] hover:bg-[#5F4FD1]'
                  : 'bg-[#3B6FE0] hover:bg-[#2955B8]'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>Add {labelSingular}</span>
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {items.map((activity, idx) => {
          const attempts = database.results
            .filter((r) => r.activityId === activity.id)
            .sort(
              (a, b) =>
                new Date(b.completedAt).getTime() -
                new Date(a.completedAt).getTime(),
            );
          const latestResult = attempts[0] ?? null;
          const totalPoints = activity.questions.reduce(
            (sum, q) => sum + q.points,
            0,
          );

          return (
            <article
              key={activity.id}
              className="bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_2px_10px_rgba(30,41,59,0.03)] hover:border-[#CBD7EE] transition-colors p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1.5">
                <p className="text-xs text-[#55637A] tabular-nums">
                  {activity.questions.length}{' '}
                  {activity.questions.length === 1 ? 'question' : 'questions'}
                  <span aria-hidden="true"> · </span>
                  {totalPoints} {totalPoints === 1 ? 'point' : 'points'}
                  <span aria-hidden="true"> · </span>
                  Target {activity.passingScore}%
                  {latestResult && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span
                        className={`font-semibold ${
                          latestResult.passed
                            ? 'text-[#15803D]'
                            : 'text-[#B45309]'
                        }`}
                      >
                        Last score: {latestResult.percentage}% (
                        {formatDuration(latestResult.durationSeconds)})
                      </span>
                    </>
                  )}
                </p>

                <button
                  type="button"
                  onClick={() => onOpenActivity(activity)}
                  className="text-left block cursor-pointer"
                >
                  <h3 className="font-display text-lg font-semibold text-[#172033] hover:text-[#2955B8] transition-colors">
                    {activity.title}
                  </h3>
                </button>

                {activity.description && (
                  <p className="text-sm text-[#55637A] line-clamp-2">
                    {activity.description}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isAdmin && (
                  <div className="flex items-center gap-1 mr-1">
                    <button
                      type="button"
                      onClick={() => onMoveActivity(activity.id, 'up')}
                      disabled={idx === 0}
                      aria-label={`Move ${activity.title} up`}
                      title="Move up"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#172033] hover:bg-[#F3F6FC] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveActivity(activity.id, 'down')}
                      disabled={idx === items.length - 1}
                      aria-label={`Move ${activity.title} down`}
                      title="Move down"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#172033] hover:bg-[#F3F6FC] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditActivity(activity)}
                      aria-label={`Edit ${activity.title}`}
                      title="Edit"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#172033] hover:bg-[#F3F6FC] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteActivity(activity)}
                      aria-label={`Delete ${activity.title}`}
                      title="Delete"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {latestResult && (
                  <button
                    type="button"
                    onClick={() => onOpenActivity(activity, latestResult)}
                    className="px-3.5 py-2 rounded-xl border border-[#E2E8F2] bg-white hover:bg-[#FAFBFD] text-xs font-medium text-[#172033] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    View Score
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenActivity(activity)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    kind === 'test'
                      ? 'bg-[#7464DF] hover:bg-[#5F4FD1]'
                      : 'bg-[#3B6FE0] hover:bg-[#2955B8]'
                  }`}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {latestResult
                      ? `Retry ${kind === 'test' ? 'Test' : 'Exercise'}`
                      : `Start ${kind === 'test' ? 'Test' : 'Exercise'}`}
                  </span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Level Back Navigation */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToChapters}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#55637A] hover:text-[#172033] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {subject.name} Chapters</span>
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={onEditChapter}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F2] bg-white hover:bg-[#FAFBFD] text-xs font-medium text-[#172033] transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit Chapter</span>
          </button>
        )}
      </div>

      {/* Chapter Header Card */}
      <section className="rounded-2xl border border-[#E2E8F2] bg-white shadow-[0_2px_12px_rgba(30,41,59,0.03)] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#3B6FE0] mb-1">
              {subject.name}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#172033]">
              {chapter.title}
            </h1>
            <p className="mt-1.5 text-sm text-[#55637A] max-w-[65ch] leading-relaxed">
              {chapter.description ||
                'Practice exercises, tests, study notes, and vocabulary lists for this chapter.'}
            </p>
          </div>

          <div className="lg:w-72 shrink-0 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#55637A]">Chapter progress</span>
              <span className="font-mono font-semibold text-[#172033] tabular-nums">
                {stats.completionPercent}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#EEF2F8] overflow-hidden">
              <div
                className={`h-full rounded-full ${theme.progressFill} transition-all duration-300`}
                style={{ width: `${stats.completionPercent}%` }}
              />
            </div>
            <p className="text-xs text-[#55637A] tabular-nums">
              {stats.exercisesCompleted}/{stats.exercisesCount} exercises
              <span aria-hidden="true"> · </span>
              {stats.testsCompleted}/{stats.testsCount} tests
              <span aria-hidden="true"> · </span>
              {stats.notesReviewed}/{stats.notesCount} notes
            </p>
          </div>
        </div>

        {chapter.learningObjectives.length > 0 && (
          <div className="pt-4 border-t border-[#EEF2F8]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2955B8] mb-2">
              <Target className="w-3.5 h-3.5 shrink-0" />
              <span>Learning Objectives</span>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-[#1E293B]">
              {chapter.learningObjectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-[#3B6FE0] mt-2 shrink-0"
                  />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Level 4 Segmented Material Tabs + Add Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Chapter materials"
          className="inline-flex flex-wrap p-1 rounded-xl bg-white border border-[#E2E8F2] shadow-[0_1px_4px_rgba(30,41,59,0.03)] self-start"
        >
          {(
            [
              {
                id: 'exercises',
                label: 'Practice Exercises',
                count: exercises.length,
                Icon: ClipboardList,
              },
              {
                id: 'tests',
                label: 'Tests',
                count: tests.length,
                Icon: BookOpen,
              },
              {
                id: 'notes',
                label: 'Study Notes',
                count: notes.length,
                Icon: FileText,
              },
              {
                id: 'vocabulary',
                label: 'Vocabulary Lists',
                count: vocabList.length,
                Icon: Languages,
              },
            ] as const
          ).map(({ id, label, count, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => onTabChange(id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#EBF2FE] text-[#2955B8]'
                    : 'text-[#55637A] hover:text-[#172033]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
                <span className="font-mono text-xs opacity-75 tabular-nums">
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        {isAdmin && (
          <div className="shrink-0">
            {activeTab === 'exercises' && (
              <button
                type="button"
                onClick={() => onAddActivity('exercise')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Exercise</span>
              </button>
            )}
            {activeTab === 'tests' && (
              <button
                type="button"
                onClick={() => onAddActivity('test')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7464DF] hover:bg-[#5F4FD1] text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Test</span>
              </button>
            )}
            {activeTab === 'notes' && (
              <button
                type="button"
                onClick={onAddNote}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Study Note</span>
              </button>
            )}
            {activeTab === 'vocabulary' && (
              <button
                type="button"
                onClick={onAddVocab}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Vocabulary Term</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* TAB 1: PRACTICE EXERCISES */}
      {activeTab === 'exercises' && renderActivityList(exercises, 'exercise')}

      {/* TAB 2: TESTS */}
      {activeTab === 'tests' && renderActivityList(tests, 'test')}

      {/* TAB 3: STUDY NOTES */}
      {activeTab === 'notes' && (
        <section aria-label="Study Notes" className="space-y-4">
          {notes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-[#CBD5E1] p-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#EBF2FE] text-[#3B6FE0] flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold text-[#172033]">
                No study notes yet
              </h2>
              <p className="mt-1 text-sm text-[#55637A] max-w-md mx-auto">
                {isAdmin
                  ? `Write summaries, formulas, and explanations for ${chapter.title}, or ask the AI Assistant to generate them.`
                  : `Study notes and theory for ${chapter.title} will appear here once added.`}
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={onAddNote}
                  className="mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Study Note</span>
                </button>
              )}
            </div>
          ) : (
            notes.map((note) => {
              const isExpanded = expandedNoteId === note.id;
              return (
                <article
                  key={note.id}
                  className="bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_2px_10px_rgba(30,41,59,0.03)] overflow-hidden"
                >
                  <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedNoteId(isExpanded ? null : note.id)
                      }
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <p className="text-xs text-[#55637A]">
                        Updated {formatShortDate(note.updatedAt)}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-semibold text-[#172033] hover:text-[#2955B8] transition-colors">
                        {note.title}
                      </h3>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleNoteReviewed(note.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          note.reviewed
                            ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                            : 'border-[#E2E8F2] bg-[#FAFBFD] text-[#55637A] hover:text-[#172033]'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{note.reviewed ? 'Reviewed' : 'Mark Reviewed'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedNoteId(isExpanded ? null : note.id)
                        }
                        className="px-3 py-1.5 rounded-xl border border-[#E2E8F2] bg-white hover:bg-[#FAFBFD] text-xs font-medium text-[#172033] cursor-pointer"
                      >
                        {isExpanded ? 'Collapse' : 'Read Note'}
                      </button>

                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => onEditNote(note)}
                            aria-label={`Edit ${note.title}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#172033] hover:bg-[#F3F6FC] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteNote(note)}
                            aria-label={`Delete ${note.title}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-[#EEF2F8] space-y-4 bg-[#FAFBFD]/60">
                      <div className="text-sm text-[#1E293B] leading-relaxed whitespace-pre-line">
                        {note.content}
                      </div>

                      {note.keyTakeaways.length > 0 && (
                        <div className="pt-3 border-t border-[#EEF2F8]">
                          <h4 className="text-xs font-semibold text-[#172033] mb-2">
                            Key Takeaways
                          </h4>
                          <ul className="space-y-1.5 text-sm text-[#55637A] list-disc pl-5">
                            {note.keyTakeaways.map((point, idx) => (
                              <li key={idx}>{point}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {/* TAB 4: VOCABULARY LISTS */}
      {activeTab === 'vocabulary' && (
        <section aria-label="Vocabulary Lists" className="space-y-4">
          {vocabList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-[#CBD5E1] p-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#F1EDFD] text-[#7464DF] flex items-center justify-center mx-auto">
                <Languages className="w-6 h-6" />
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold text-[#172033]">
                No vocabulary terms yet
              </h2>
              <p className="mt-1 text-sm text-[#55637A] max-w-md mx-auto">
                {isAdmin
                  ? 'Build a glossary or language vocabulary list with definitions and example sentences.'
                  : 'Vocabulary terms for this chapter will appear here once added.'}
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={onAddVocab}
                  className="mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add First Term</span>
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_2px_10px_rgba(30,41,59,0.03)] overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-[#EEF2F8] flex items-center justify-between gap-4 bg-[#FAFBFD]">
                <p className="text-xs font-medium text-[#55637A] tabular-nums">
                  {stats.vocabMastered} of {vocabList.length} terms mastered
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setHideDefinitions((prev) => !prev);
                    setRevealedVocabIds({});
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F2] bg-white hover:bg-[#F3F1FC] text-xs font-medium text-[#172033] transition-colors cursor-pointer"
                >
                  {hideDefinitions ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-[#3B6FE0]" />
                      <span>Show All Definitions</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-[#7464DF]" />
                      <span>Quiz Mode (Hide Definitions)</span>
                    </>
                  )}
                </button>
              </div>

              <div className="divide-y divide-[#EEF2F8]">
                {vocabList.map((item) => {
                  const isVisible =
                    !hideDefinitions || Boolean(revealedVocabIds[item.id]);

                  return (
                    <div
                      key={item.id}
                      className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 flex-1 min-w-0">
                        <div className="md:col-span-4">
                          <p className="font-display text-base font-semibold text-[#172033]">
                            {item.term}
                          </p>
                        </div>

                        <div className="md:col-span-8 space-y-1">
                          {isVisible ? (
                            <>
                              <p className="text-sm text-[#1E293B]">
                                {item.definition}
                              </p>
                              {item.example && (
                                <p className="text-xs text-[#55637A] italic">
                                  &ldquo;{item.example}&rdquo;
                                </p>
                              )}
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedVocabIds((prev) => ({
                                  ...prev,
                                  [item.id]: true,
                                }))
                              }
                              className="text-xs font-medium text-[#3B6FE0] hover:underline cursor-pointer"
                            >
                              Click to reveal definition
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleVocabMastered(item.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                            item.mastered
                              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                              : 'border-[#E2E8F2] bg-[#FAFBFD] text-[#55637A] hover:text-[#172033]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {item.mastered ? 'Mastered' : 'Mark Mastered'}
                          </span>
                        </button>

                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => onEditVocab(item)}
                              aria-label={`Edit ${item.term}`}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#172033] hover:bg-[#F3F6FC] cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteVocab(item)}
                              aria-label={`Delete ${item.term}`}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
