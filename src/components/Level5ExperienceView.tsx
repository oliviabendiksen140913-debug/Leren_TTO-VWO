import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  HelpCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type {
  ActivityResult,
  Chapter,
  ChapterActivity,
  Subject,
} from '../types/studyora';
import { formatDuration, formatShortDate } from '../utils/storage';

interface Level5ExperienceViewProps {
  subject: Subject;
  chapter: Chapter;
  activity: ChapterActivity;
  initialResult: ActivityResult | null;
  onBackToChapter: () => void;
  onSubmitAnswers: (
    answers: Record<string, string>,
    durationSeconds: number,
  ) => Promise<ActivityResult>;
}

export function Level5ExperienceView({
  subject,
  chapter,
  activity,
  initialResult,
  onBackToChapter,
  onSubmitAnswers,
}: Level5ExperienceViewProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [visibleHints, setVisibleHints] = useState<Record<string, boolean>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedResult, setSubmittedResult] = useState<ActivityResult | null>(
    initialResult,
  );

  useEffect(() => {
    setSubmittedResult(initialResult);
    setSubmitError('');
    setSubmitting(false);
    if (!initialResult) {
      setAnswers({});
      setVisibleHints({});
      setElapsedSeconds(0);
    }
  }, [activity.id, initialResult]);

  useEffect(() => {
    if (submittedResult) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [submittedResult]);

  const totalQuestions = activity.questions.length;
  const answeredCount = activity.questions.filter(
    (q) => (answers[q.id] ?? '').trim().length > 0,
  ).length;
  const totalPoints = activity.questions.reduce((sum, q) => sum + q.points, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await onSubmitAnswers(answers, Math.max(1, elapsedSeconds));
      setSubmittedResult(result);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to submit answers.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = () => {
    setSubmittedResult(null);
    setAnswers({});
    setVisibleHints({});
    setElapsedSeconds(0);
    setSubmitError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const kindLabel = activity.kind === 'test' ? 'Test' : 'Practice Exercise';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Level 5 Back Navigation */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToChapter}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#55637A] hover:text-[#172033] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {chapter.title}</span>
        </button>

        {!submittedResult && (
          <div className="inline-flex items-center gap-3 text-xs font-mono text-[#55637A] tabular-nums">
            <span>
              {answeredCount}/{totalQuestions} answered
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#3B6FE0]" />
              {formatDuration(elapsedSeconds)}
            </span>
          </div>
        )}
      </div>

      {/* Activity Header Card */}
      <section className="rounded-2xl border border-[#E2E8F2] bg-white shadow-[0_2px_12px_rgba(30,41,59,0.03)] p-6 sm:p-8">
        <p className="text-xs font-medium text-[#3B6FE0]">
          {subject.name}
          <span aria-hidden="true"> · </span>
          {chapter.title}
          <span aria-hidden="true"> · </span>
          {kindLabel}
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#172033]">
          {activity.title}
        </h1>
        {activity.description && (
          <p className="mt-2 text-sm text-[#55637A] leading-relaxed">
            {activity.description}
          </p>
        )}
        <p className="mt-3 text-xs text-[#55637A] tabular-nums">
          {totalQuestions} {totalQuestions === 1 ? 'question' : 'questions'}
          <span aria-hidden="true"> · </span>
          {totalPoints} total {totalPoints === 1 ? 'point' : 'points'}
          <span aria-hidden="true"> · </span>
          Pass target {activity.passingScore}%
        </p>
      </section>

      {/* RESULTS & CORRECTIONS SCREEN */}
      {submittedResult ? (
        <div className="space-y-6">
          {/* Score Banner */}
          <section className="rounded-2xl border border-[#E2E8F2] bg-gradient-to-br from-white via-[#F7FAFF] to-[#F3F1FC] shadow-[0_2px_14px_rgba(30,41,59,0.04)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 ${
                  submittedResult.passed
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : 'bg-[#FEF3C7] text-[#B45309]'
                }`}
              >
                <Award className="w-8 h-8" />
              </div>

              <div>
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    submittedResult.passed
                      ? 'text-[#15803D]'
                      : 'text-[#B45309]'
                  }`}
                >
                  {submittedResult.passed ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        Completed &amp; Passed (target {activity.passingScore}%)
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4" />
                      <span>
                        Completed · Needs Review (target {activity.passingScore}%)
                      </span>
                    </>
                  )}
                </div>

                <p className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#172033] tabular-nums">
                  {submittedResult.percentage}%
                </p>

                <p className="mt-0.5 text-xs text-[#55637A] tabular-nums">
                  Score: {submittedResult.score} / {submittedResult.maxScore} points
                  <span aria-hidden="true"> · </span>
                  {formatDuration(submittedResult.durationSeconds)}
                  <span aria-hidden="true"> · </span>
                  {formatShortDate(submittedResult.completedAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DCE3F0] bg-white hover:bg-[#F6F8FC] text-sm font-medium text-[#172033] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#3B6FE0]" />
                <span>Retry {kindLabel}</span>
              </button>

              <button
                type="button"
                onClick={onBackToChapter}
                className="px-5 py-2.5 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Back to Chapter
              </button>
            </div>
          </section>

          {/* Question-by-Question Corrections */}
          <section aria-label="Corrections" className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#172033]">
              Answers &amp; Corrections
            </h2>

            <div className="space-y-3">
              {activity.questions.map((q, idx) => {
                const record = submittedResult.answers.find(
                  (a) => a.questionId === q.id,
                );
                const isCorrect = record?.isCorrect ?? false;
                const userAnswerDisplay =
                  record?.userAnswer || 'No answer provided';

                return (
                  <article
                    key={q.id}
                    className="bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_2px_10px_rgba(30,41,59,0.03)] p-6 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <p className="font-display text-base font-semibold text-[#172033]">
                        <span className="font-mono text-xs text-[#55637A] mr-2">
                          Q{idx + 1}.
                        </span>
                        {q.prompt}
                      </p>

                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 tabular-nums ${
                          isCorrect ? 'text-[#15803D]' : 'text-[#DC2626]'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        <span>
                          {isCorrect ? 'Correct' : 'Incorrect'} ({record?.pointsEarned ?? 0}/
                          {q.points} pts)
                        </span>
                      </span>
                    </div>

                    <div className="space-y-1.5 text-sm pl-1">
                      <p className="text-[#55637A]">
                        Your answer:{' '}
                        <span
                          className={`font-medium ${
                            isCorrect ? 'text-[#15803D]' : 'text-[#DC2626]'
                          }`}
                        >
                          {userAnswerDisplay}
                        </span>
                      </p>

                      {!isCorrect && (
                        <p className="text-[#55637A]">
                          Correct answer:{' '}
                          <span className="font-semibold text-[#15803D]">
                            {q.correctAnswer}
                          </span>
                        </p>
                      )}

                      {q.explanation && (
                        <div className="mt-2 rounded-xl bg-[#F5F8FF] border border-[#DCE7FC] px-4 py-2.5 text-xs text-[#1E3A8A] leading-relaxed">
                          <span className="font-semibold">Explanation: </span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        /* QUESTIONS TAKING VIEW */
        <form onSubmit={handleSubmit} className="space-y-5">
          {activity.questions.map((question, qIndex) => {
            const currentValue = answers[question.id] ?? '';
            const hintVisible = visibleHints[question.id] ?? false;

            return (
              <article
                key={question.id}
                className="bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_2px_10px_rgba(30,41,59,0.03)] p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-3 text-xs text-[#55637A]">
                  <span>
                    Question {qIndex + 1} of {totalQuestions}
                    <span aria-hidden="true"> · </span>
                    {question.type === 'multiple-choice'
                      ? 'Multiple choice'
                      : 'Open answer'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {question.points}{' '}
                    {question.points === 1 ? 'point' : 'points'}
                  </span>
                </div>

                <h2 className="font-display text-lg font-semibold text-[#172033] leading-snug">
                  {question.prompt}
                </h2>

                {question.type === 'multiple-choice' ? (
                  <div className="space-y-2.5">
                    {question.options.map((opt, optIdx) => {
                      const selected = currentValue === opt;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [question.id]: opt,
                            }))
                          }
                          className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all flex items-center gap-3 cursor-pointer ${
                            selected
                              ? 'border-[#3B6FE0] bg-[#EBF2FE]/70 text-[#172033] font-medium'
                              : 'border-[#E2E8F2] bg-[#FAFBFD] text-[#172033] hover:bg-white'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                              selected
                                ? 'border-[#3B6FE0] bg-[#3B6FE0]'
                                : 'border-[#CBD5E1] bg-white'
                            }`}
                          >
                            {selected && (
                              <span className="w-2 h-2 rounded-full bg-white" />
                            )}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor={`open-q-${question.id}`}
                      className="block text-xs font-medium text-[#55637A] mb-1.5"
                    >
                      Your Answer
                    </label>
                    <input
                      id={`open-q-${question.id}`}
                      type="text"
                      value={currentValue}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [question.id]: e.target.value,
                        }))
                      }
                      placeholder="Type your answer here..."
                      className="w-full px-4 py-3 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
                    />
                  </div>
                )}

                {question.hint && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleHints((prev) => ({
                          ...prev,
                          [question.id]: !hintVisible,
                        }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7464DF] hover:text-[#5F4FD1] cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>{hintVisible ? 'Hide Hint' : 'Show Hint'}</span>
                    </button>
                    {hintVisible && (
                      <p className="mt-2 rounded-xl bg-[#F8F6FE] border border-[#E5E1F9] px-4 py-2.5 text-xs text-[#4C3FB5]">
                        {question.hint}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}

          {/* Bottom Submit Bar */}
          <div className="bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_2px_10px_rgba(30,41,59,0.03)] p-5 sm:p-6 space-y-3">
            {submitError && (
              <p className="text-xs font-medium text-[#DC2626]" role="alert">
                {submitError}
              </p>
            )}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-[#55637A] tabular-nums">
                {answeredCount} of {totalQuestions} questions answered
              </p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onBackToChapter}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E8F2] bg-white hover:bg-[#F6F8FC] text-sm font-medium text-[#172033] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] disabled:opacity-60 text-white text-sm font-medium shadow-[0_2px_10px_rgba(59,111,224,0.22)] transition-colors cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Answers'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
