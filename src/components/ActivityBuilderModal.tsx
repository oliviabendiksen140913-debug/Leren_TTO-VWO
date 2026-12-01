import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  ActivityKind,
  ChapterActivity,
  QuestionItem,
  QuestionType,
} from '../types/studyora';
import { createId } from '../utils/storage';

interface ActivityBuilderModalProps {
  open: boolean;
  kind: ActivityKind;
  editingActivity: ChapterActivity | null;
  onClose: () => void;
  onSave: (data: {
    kind: ActivityKind;
    title: string;
    description: string;
    passingScore: number;
    questions: QuestionItem[];
  }) => void;
}

function createBlankQuestion(): QuestionItem {
  return {
    id: createId('q'),
    prompt: '',
    type: 'multiple-choice',
    options: ['', '', '', ''],
    correctAnswer: '',
    points: 1,
    hint: '',
    explanation: '',
  };
}

export function ActivityBuilderModal({
  open,
  kind,
  editingActivity,
  onClose,
  onSave,
}: ActivityBuilderModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [passingScore, setPassingScore] = useState(70);
  const [questions, setQuestions] = useState<QuestionItem[]>([
    createBlankQuestion(),
  ]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (editingActivity) {
        setTitle(editingActivity.title);
        setDescription(editingActivity.description);
        setPassingScore(editingActivity.passingScore);
        setQuestions(
          editingActivity.questions.length > 0
            ? editingActivity.questions.map((q) => ({
                ...q,
                options: q.options.length > 0 ? [...q.options] : ['', ''],
              }))
            : [createBlankQuestion()],
        );
      } else {
        setTitle('');
        setDescription('');
        setPassingScore(kind === 'test' ? 70 : 60);
        setQuestions([createBlankQuestion()]);
      }
      setError('');
    }
  }, [open, kind, editingActivity]);

  if (!open) return null;

  const activeKind = editingActivity?.kind ?? kind;
  const labelSingular = activeKind === 'test' ? 'Test' : 'Practice Exercise';

  const updateQuestion = (index: number, patch: Partial<QuestionItem>) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, ...patch } : q)),
    );
    if (error) setError('');
  };

  const updateQuestionOption = (
    qIndex: number,
    optIndex: number,
    value: string,
  ) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        const previousVal = q.options[optIndex];
        const nextOptions = q.options.map((opt, oIdx) =>
          oIdx === optIndex ? value : opt,
        );
        const nextCorrect =
          q.correctAnswer === previousVal ? value : q.correctAnswer;
        return { ...q, options: nextOptions, correctAnswer: nextCorrect };
      }),
    );
    if (error) setError('');
  };

  const handleRemoveOption = (qIndex: number, optIndex: number) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex || q.options.length <= 2) return q;
        const removed = q.options[optIndex];
        return {
          ...q,
          options: q.options.filter((_, oIdx) => oIdx !== optIndex),
          correctAnswer: q.correctAnswer === removed ? '' : q.correctAnswer,
        };
      }),
    );
  };

  const handleRemoveQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(`Please enter a title for this ${labelSingular.toLowerCase()}.`);
      return;
    }

    const validated: QuestionItem[] = [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.prompt.trim()) {
        setError(`Question ${i + 1} needs a question prompt.`);
        return;
      }
      if (q.type === 'multiple-choice') {
        const cleanedOptions = q.options.map((o) => o.trim()).filter(Boolean);
        if (cleanedOptions.length < 2) {
          setError(`Question ${i + 1} needs at least 2 answer options.`);
          return;
        }
        if (
          !q.correctAnswer.trim() ||
          !cleanedOptions.includes(q.correctAnswer.trim())
        ) {
          setError(`Question ${i + 1} needs a selected correct answer.`);
          return;
        }
        validated.push({
          ...q,
          prompt: q.prompt.trim(),
          options: cleanedOptions,
          correctAnswer: q.correctAnswer.trim(),
          points: Math.max(1, Number(q.points) || 1),
          hint: q.hint.trim(),
          explanation: q.explanation.trim(),
        });
      } else {
        if (!q.correctAnswer.trim()) {
          setError(`Question ${i + 1} needs an expected answer.`);
          return;
        }
        validated.push({
          ...q,
          prompt: q.prompt.trim(),
          options: [],
          correctAnswer: q.correctAnswer.trim(),
          points: Math.max(1, Number(q.points) || 1),
          hint: q.hint.trim(),
          explanation: q.explanation.trim(),
        });
      }
    }

    onSave({
      kind: activeKind,
      title: title.trim(),
      description: description.trim(),
      passingScore: Math.max(1, Math.min(100, Number(passingScore) || 70)),
      questions: validated,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172033]/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-builder-title"
    >
      <div className="w-full max-w-3xl bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_20px_48px_rgba(23,32,51,0.16)] overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-5 border-b border-[#E2E8F2] flex items-center justify-between shrink-0">
          <div>
            <h2
              id="activity-builder-title"
              className="font-display text-lg font-semibold text-[#172033]"
            >
              {editingActivity ? `Edit ${labelSingular}` : `New ${labelSingular}`}
            </h2>
            <p className="text-xs text-[#55637A] mt-0.5">
              Add multiple-choice and open-answer questions with optional hints and corrections.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close builder"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#55637A] hover:bg-[#F6F8FC] hover:text-[#172033] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-3">
              <label
                htmlFor="activity-title"
                className="block text-xs font-medium text-[#172033] mb-1.5"
              >
                {labelSingular} Title
              </label>
              <input
                id="activity-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder={
                  activeKind === 'test'
                    ? 'e.g. Chapter 1 Assessment'
                    : 'e.g. Practice Set A: Core Concepts'
                }
                autoFocus
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
              />
            </div>

            <div>
              <label
                htmlFor="activity-pass"
                className="block text-xs font-medium text-[#172033] mb-1.5"
              >
                Pass Target (%)
              </label>
              <input
                id="activity-pass"
                type="number"
                min={1}
                max={100}
                value={passingScore}
                onChange={(e) => setPassingScore(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm font-mono text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="activity-desc"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Instructions / Description (optional)
            </label>
            <input
              id="activity-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly explain what this covers"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
            />
          </div>

          {/* Questions Builder */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pt-2 border-t border-[#EEF2F8]">
              <h3 className="font-display text-sm font-semibold text-[#172033]">
                Questions ({questions.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setQuestions((prev) => [...prev, createBlankQuestion()])
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EBF2FE] hover:bg-[#DCE8FD] text-xs font-medium text-[#2955B8] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Question</span>
              </button>
            </div>

            <div className="divide-y divide-[#E2E8F2]">
              {questions.map((q, qIndex) => (
                <div key={q.id} className="py-5 first:pt-2 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-display text-sm font-semibold text-[#172033]">
                      Question {qIndex + 1}
                    </span>

                    <div className="flex items-center gap-2.5">
                      <select
                        value={q.type}
                        onChange={(e) => {
                          const nextType = e.target.value as QuestionType;
                          updateQuestion(qIndex, {
                            type: nextType,
                            options:
                              nextType === 'multiple-choice' && q.options.length < 2
                                ? ['', '', '', '']
                                : q.options,
                            correctAnswer: '',
                          });
                        }}
                        aria-label={`Question ${qIndex + 1} type`}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F2] bg-[#FAFBFD] text-xs font-medium text-[#172033]"
                      >
                        <option value="multiple-choice">Multiple Choice</option>
                        <option value="open-answer">Open Answer</option>
                      </select>

                      <label className="flex items-center gap-1.5 text-xs text-[#55637A]">
                        <span>Pts</span>
                        <input
                          type="number"
                          min={1}
                          max={25}
                          value={q.points}
                          onChange={(e) =>
                            updateQuestion(qIndex, {
                              points: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-14 px-2 py-1.5 rounded-lg border border-[#E2E8F2] bg-[#FAFBFD] text-xs font-mono text-[#172033] tabular-nums"
                        />
                      </label>

                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveQuestion(qIndex)}
                          aria-label={`Remove question ${qIndex + 1}`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={q.prompt}
                    onChange={(e) =>
                      updateQuestion(qIndex, { prompt: e.target.value })
                    }
                    placeholder="Enter the question..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
                  />

                  {q.type === 'multiple-choice' ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#55637A]">
                          Select the correct option:
                        </span>
                        {q.options.length < 6 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateQuestion(qIndex, {
                                options: [...q.options, ''],
                              })
                            }
                            className="text-xs font-medium text-[#3B6FE0] hover:text-[#2955B8] cursor-pointer"
                          >
                            + Add Option
                          </button>
                        )}
                      </div>

                      {q.options.map((opt, optIndex) => {
                        const isSelected =
                          opt.trim().length > 0 &&
                          q.correctAnswer.trim() === opt.trim();
                        return (
                          <div key={optIndex} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`act-q-${q.id}-correct`}
                              checked={isSelected}
                              disabled={!opt.trim()}
                              onChange={() =>
                                updateQuestion(qIndex, {
                                  correctAnswer: opt.trim(),
                                })
                              }
                              aria-label={`Mark option ${optIndex + 1} as correct`}
                              className="w-4 h-4 accent-[#3B6FE0] cursor-pointer"
                            />
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) =>
                                updateQuestionOption(
                                  qIndex,
                                  optIndex,
                                  e.target.value,
                                )
                              }
                              placeholder={`Option ${optIndex + 1}`}
                              className="flex-1 px-3 py-2 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30"
                            />
                            {q.options.length > 2 && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveOption(qIndex, optIndex)
                                }
                                aria-label={`Delete option ${optIndex + 1}`}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs text-[#55637A] mb-1">
                        Expected Correct Answer (checked case-insensitively)
                      </label>
                      <input
                        type="text"
                        value={q.correctAnswer}
                        onChange={(e) =>
                          updateQuestion(qIndex, {
                            correctAnswer: e.target.value,
                          })
                        }
                        placeholder="Type the expected answer..."
                        className="w-full px-3 py-2 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={q.hint}
                      onChange={(e) =>
                        updateQuestion(qIndex, { hint: e.target.value })
                      }
                      placeholder="Hint (optional)"
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F2] bg-white text-xs text-[#55637A] focus:text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30"
                    />
                    <input
                      type="text"
                      value={q.explanation}
                      onChange={(e) =>
                        updateQuestion(qIndex, { explanation: e.target.value })
                      }
                      placeholder="Correction explanation (optional)"
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F2] bg-white text-xs text-[#55637A] focus:text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#DC2626]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-[#EEF2F8] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#E2E8F2] bg-white text-sm font-medium text-[#172033] hover:bg-[#F6F8FC] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {editingActivity ? `Save ${labelSingular}` : `Create ${labelSingular}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
