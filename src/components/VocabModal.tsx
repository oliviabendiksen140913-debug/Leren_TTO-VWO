import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { VocabItem } from '../types/studyora';

interface VocabModalProps {
  open: boolean;
  editingVocab: VocabItem | null;
  onClose: () => void;
  onSave: (data: { term: string; definition: string; example: string }) => void;
}

export function VocabModal({
  open,
  editingVocab,
  onClose,
  onSave,
}: VocabModalProps) {
  const [term, setTerm] = useState('');
  const [definition, setDefinition] = useState('');
  const [example, setExample] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (editingVocab) {
        setTerm(editingVocab.term);
        setDefinition(editingVocab.definition);
        setExample(editingVocab.example);
      } else {
        setTerm('');
        setDefinition('');
        setExample('');
      }
      setError('');
    }
  }, [open, editingVocab]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim()) {
      setError('Please enter a term or word.');
      return;
    }
    if (!definition.trim()) {
      setError('Please enter the definition or translation.');
      return;
    }
    onSave({
      term: term.trim(),
      definition: definition.trim(),
      example: example.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172033]/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vocab-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_20px_48px_rgba(23,32,51,0.16)] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E2E8F2] flex items-center justify-between">
          <div>
            <h2
              id="vocab-modal-title"
              className="font-display text-lg font-semibold text-[#172033]"
            >
              {editingVocab ? 'Edit Vocabulary Term' : 'Add Vocabulary Term'}
            </h2>
            <p className="text-xs text-[#55637A] mt-0.5">
              Build key terms, definitions, or translations for this chapter.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close vocabulary dialog"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#55637A] hover:bg-[#F6F8FC] hover:text-[#172033] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="vocab-term"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Term / Word
            </label>
            <input
              id="vocab-term"
              type="text"
              value={term}
              onChange={(e) => {
                setTerm(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Osmosis"
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
            />
          </div>

          <div>
            <label
              htmlFor="vocab-definition"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Definition / Translation
            </label>
            <textarea
              id="vocab-definition"
              rows={3}
              value={definition}
              onChange={(e) => {
                setDefinition(e.target.value);
                if (error) setError('');
              }}
              placeholder="Clear definition or translation..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0] resize-none"
            />
          </div>

          <div>
            <label
              htmlFor="vocab-example"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Example Sentence or Context (optional)
            </label>
            <input
              id="vocab-example"
              type="text"
              value={example}
              onChange={(e) => setExample(e.target.value)}
              placeholder="Example usage in a sentence or problem"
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
              {editingVocab ? 'Save Changes' : 'Add Term'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
