import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { AvatarTone, StudentProfile } from '../types/studyora';
import { getInitials } from '../utils/storage';

const AVATAR_TONES: Record<AvatarTone, { label: string; classes: string }> = {
  'soft-blue': {
    label: 'Soft Blue',
    classes: 'bg-[#EBF2FE] text-[#2955B8]',
  },
  lavender: {
    label: 'Lavender',
    classes: 'bg-[#F1EDFD] text-[#624FD6]',
  },
  indigo: {
    label: 'Indigo',
    classes: 'bg-[#EAE9FC] text-[#4B44B8]',
  },
};

interface StudentModalProps {
  open: boolean;
  editingStudent: StudentProfile | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    studyLevel: string;
    goal: string;
    avatarTone: AvatarTone;
    passcode?: string;
  }) => void;
}

export function StudentModal({
  open,
  editingStudent,
  onClose,
  onSave,
}: StudentModalProps) {
  const [name, setName] = useState('');
  const [studyLevel, setStudyLevel] = useState('');
  const [goal, setGoal] = useState('');
  const [avatarTone, setAvatarTone] = useState<AvatarTone>('soft-blue');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (editingStudent) {
        setName(editingStudent.name);
        setStudyLevel(editingStudent.studyLevel);
        setGoal(editingStudent.goal);
        setAvatarTone(editingStudent.avatarTone);
        setPasscode('');
      } else {
        setName('');
        setStudyLevel('');
        setGoal('');
        setAvatarTone('soft-blue');
        setPasscode('');
      }
      setError('');
    }
  }, [open, editingStudent]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter the student name.');
      return;
    }
    if (passcode.trim() && passcode.trim().length < 4) {
      setError('Student passcode must be at least 4 characters.');
      return;
    }
    onSave({
      name: name.trim(),
      studyLevel: studyLevel.trim() || 'Student',
      goal: goal.trim(),
      avatarTone,
      passcode: passcode.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172033]/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_20px_48px_rgba(23,32,51,0.16)] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E2E8F2] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl ${AVATAR_TONES[avatarTone].classes} flex items-center justify-center font-display font-bold text-sm shrink-0`}
            >
              {getInitials(name || 'ST')}
            </div>
            <div>
              <h2
                id="student-modal-title"
                className="font-display text-lg font-semibold text-[#172033]"
              >
                {editingStudent ? 'Edit Student Profile' : 'Add Student Profile'}
              </h2>
              <p className="text-xs text-[#55637A]">
                Students access only their own subjects and progress.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close student dialog"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#55637A] hover:bg-[#F6F8FC] hover:text-[#172033] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="student-name"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Student Name
            </label>
            <input
              id="student-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Emma de Vries"
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
            />
          </div>

          <div>
            <label
              htmlFor="student-level"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Grade / Study Track (optional)
            </label>
            <input
              id="student-level"
              type="text"
              value={studyLevel}
              onChange={(e) => setStudyLevel(e.target.value)}
              placeholder="e.g. TTO-VWO Year 2"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
            />
          </div>

          <div>
            <label
              htmlFor="student-goal"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Learning Focus (optional)
            </label>
            <input
              id="student-goal"
              type="text"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g. Prepare for spring exams"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
            />
          </div>

          <div>
            <label
              htmlFor="student-passcode"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              {editingStudent
                ? 'Update Student Passcode (leave blank to keep current)'
                : 'Student Passcode (optional — student sets on first sign-in if blank)'}
            </label>
            <input
              id="student-passcode"
              type="password"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                if (error) setError('');
              }}
              placeholder="At least 4 characters"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#172033] mb-1.5">
              Avatar Color
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(AVATAR_TONES) as AvatarTone[]).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setAvatarTone(tone)}
                  className={`py-2 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    avatarTone === tone
                      ? 'border-[#3B6FE0] bg-[#EBF2FE] text-[#2955B8]'
                      : 'border-[#E2E8F2] bg-white text-[#55637A] hover:bg-[#FAFBFD]'
                  }`}
                >
                  {AVATAR_TONES[tone].label}
                </button>
              ))}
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
              className="px-4 py-2 rounded-xl border border-[#E2E8F2] bg-white text-sm font-medium text-[#172033] hover:bg-[#F6F8FC] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {editingStudent ? 'Save Profile' : 'Create Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
