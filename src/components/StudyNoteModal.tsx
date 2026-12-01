import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { StudyNote } from '../types/studyora';

interface StudyNoteModalProps {
  open: boolean;
  editingNote: StudyNote | null;
  onClose: () => void;
  onSave: (data: {
    title: string;
    content: string;
    keyTakeaways: string[];
  }) => void;
}

export function StudyNoteModal({
  open,
  editingNote,
  onClose,
  onSave,
}: StudyNoteModalProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [takeawaysRaw, setTakeawaysRaw] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (editingNote) {
        setTitle(editingNote.title);
        setContent(editingNote.content);
        setTakeawaysRaw(editingNote.keyTakeaways.join('\n'));
      } else {
        setTitle('');
        setContent('');
        setTakeawaysRaw('');
      }
      setError('');
    }
  }, [open, editingNote]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a title for these study notes.');
      return;
    }
    if (!content.trim()) {
      setError('Please add your study notes.');
      return;
    }
    const keyTakeaways = takeawaysRaw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    onSave({
      title: title.trim(),
      content: content.trim(),
      keyTakeaways,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172033]/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-modal-title"
    >
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_20px_48px_rgba(23,32,51,0.16)] overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-5 border-b border-[#E2E8F2] flex items-center justify-between shrink-0">
          <div>
            <h2
              id="note-modal-title"
              className="font-display text-lg font-semibold text-[#172033]"
            >
              {editingNote ? 'Edit Study Note' : 'Add Study Note'}
            </h2>
            <p className="text-xs text-[#55637A] mt-0.5">
              Summarize concepts, formulas, and key ideas for this chapter.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close study note dialog"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#55637A] hover:bg-[#F6F8FC] hover:text-[#172033] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div>
            <label
              htmlFor="note-title"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Note Title
            </label>
            <input
              id="note-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Core Definitions & Formulas"
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
            />
          </div>

          <div>
            <label
              htmlFor="note-content"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Notes
            </label>
            <textarea
              id="note-content"
              rows={7}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (error) setError('');
              }}
              placeholder="Write your explanation, examples, and summary here..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
            />
          </div>

          <div>
            <label
              htmlFor="note-takeaways"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Key Takeaways (one per line, optional)
            </label>
            <textarea
              id="note-takeaways"
              rows={3}
              value={takeawaysRaw}
              onChange={(e) => setTakeawaysRaw(e.target.value)}
              placeholder="Write short takeaway bullets, one on each line..."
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
              {editingNote ? 'Save Changes' : 'Save Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
