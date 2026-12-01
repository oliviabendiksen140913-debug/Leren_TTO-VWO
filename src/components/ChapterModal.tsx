import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Chapter } from '../types/studyora';

interface ChapterModalProps {
  open: boolean;
  editingChapter: Chapter | null;
  subjectName: string;
  onClose: () => void;
  onSave: (data: {
    title: string;
    description: string;
    learningObjectives: string[];
  }) => void;
}

export function ChapterModal({
  open,
  editingChapter,
  subjectName,
  onClose,
  onSave,
}: ChapterModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [objectivesRaw, setObjectivesRaw] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (editingChapter) {
        setTitle(editingChapter.title);
        setDescription(editingChapter.description);
        setObjectivesRaw(editingChapter.learningObjectives.join('\n'));
      } else {
        setTitle('');
        setDescription('');
        setObjectivesRaw('');
      }
      setError('');
    }
  }, [open, editingChapter]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a chapter title.');
      return;
    }
    const learningObjectives = objectivesRaw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    onSave({
      title: title.trim(),
      description: description.trim(),
      learningObjectives,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172033]/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chapter-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_20px_48px_rgba(23,32,51,0.16)] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E2E8F2] flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#3B6FE0]">{subjectName}</p>
            <h2
              id="chapter-modal-title"
              className="font-display text-lg font-semibold text-[#172033]"
            >
              {editingChapter ? 'Edit Chapter' : 'Add New Chapter'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close chapter dialog"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#55637A] hover:bg-[#F6F8FC] hover:text-[#172033] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="chapter-title"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Chapter Title
            </label>
            <input
              id="chapter-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Chapter 4: Cases & Prepositions"
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
            />
          </div>

          <div>
            <label
              htmlFor="chapter-description"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Topics Covered (optional)
            </label>
            <textarea
              id="chapter-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly summarize what this chapter focuses on..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0] resize-none"
            />
          </div>

          <div>
            <label
              htmlFor="chapter-objectives"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Learning Objectives (one per line, optional)
            </label>
            <textarea
              id="chapter-objectives"
              rows={4}
              value={objectivesRaw}
              onChange={(e) => setObjectivesRaw(e.target.value)}
              placeholder="Understand the four German grammatical cases&#10;Use accusative and dative prepositions accurately&#10;Decline personal pronouns across cases"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[#DC2626]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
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
              {editingChapter ? 'Save Changes' : 'Create Chapter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
