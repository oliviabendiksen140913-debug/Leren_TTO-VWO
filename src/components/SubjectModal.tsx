import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Subject, SubjectColorId, SubjectIconId } from '../types/studyora';
import { SUBJECT_ICONS, SUBJECT_THEMES } from '../utils/themes';

interface SubjectModalProps {
  open: boolean;
  editingSubject: Subject | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    code: string;
    description: string;
    color: SubjectColorId;
    icon: SubjectIconId;
  }) => void;
}

export function SubjectModal({
  open,
  editingSubject,
  onClose,
  onSave,
}: SubjectModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<SubjectColorId>('soft-blue');
  const [icon, setIcon] = useState<SubjectIconId>('book');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (editingSubject) {
        setName(editingSubject.name);
        setCode(editingSubject.code);
        setDescription(editingSubject.description);
        setColor(editingSubject.color);
        setIcon(editingSubject.icon);
      } else {
        setName('');
        setCode('');
        setDescription('');
        setColor('soft-blue');
        setIcon('book');
      }
      setError('');
    }
  }, [open, editingSubject]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a subject name.');
      return;
    }
    onSave({
      name: trimmedName,
      code: code.trim(),
      description: description.trim(),
      color,
      icon,
    });
  };

  const colorList = Object.values(SUBJECT_THEMES);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172033]/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_20px_48px_rgba(23,32,51,0.16)] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E2E8F2] flex items-center justify-between">
          <div>
            <h2
              id="subject-modal-title"
              className="font-display text-lg font-semibold text-[#172033]"
            >
              {editingSubject ? 'Edit Subject' : 'Add New Subject'}
            </h2>
            <p className="text-xs text-[#55637A] mt-0.5">
              Organize study materials, practice exercises, and tests in one space.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close subject dialog"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#55637A] hover:bg-[#F6F8FC] hover:text-[#172033] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="subject-name"
                className="block text-xs font-medium text-[#172033] mb-1.5"
              >
                Subject Name
              </label>
              <input
                id="subject-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Linear Algebra"
                autoFocus
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0] transition-all"
              />
            </div>
            <div>
              <label
                htmlFor="subject-code"
                className="block text-xs font-medium text-[#172033] mb-1.5"
              >
                Code / Level
              </label>
              <input
                id="subject-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. MATH 201"
                maxLength={20}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0] transition-all"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="subject-description"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Description or Learning Focus
            </label>
            <textarea
              id="subject-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe the topics, syllabus, or goals for this subject..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0] transition-all resize-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#172033] mb-2">
              Color Accent
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {colorList.map((theme) => {
                const selected = color === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setColor(theme.id)}
                    className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border text-[11px] font-medium transition-all cursor-pointer ${
                      selected
                        ? 'border-[#3B6FE0] bg-[#F5F8FF] text-[#172033]'
                        : 'border-[#E2E8F2] bg-white text-[#55637A] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-black/10"
                      style={{ backgroundColor: theme.swatchHex }}
                    />
                    <span className="truncate max-w-full">{theme.label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#172033] mb-2">
              Subject Icon
            </span>
            <div className="grid grid-cols-5 gap-2">
              {SUBJECT_ICONS.map(({ id, label, Icon }) => {
                const selected = icon === id;
                const activeTheme = SUBJECT_THEMES[color];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setIcon(id)}
                    title={label}
                    aria-label={label}
                    className={`h-11 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                      selected
                        ? `border-[#3B6FE0] ${activeTheme.iconBg} ${activeTheme.iconText}`
                        : 'border-[#E2E8F2] bg-white text-[#55637A] hover:bg-[#F6F8FC] hover:text-[#172033]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                );
              })}
            </div>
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
              className="px-4 py-2 rounded-xl border border-[#E2E8F2] bg-white text-sm font-medium text-[#172033] hover:bg-[#F6F8FC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium shadow-[0_2px_8px_rgba(59,111,224,0.2)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {editingSubject ? 'Save Changes' : 'Create Subject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
