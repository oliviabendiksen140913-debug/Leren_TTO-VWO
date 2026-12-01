import { useEffect, useState } from 'react';
import { Lock, ShieldCheck, UserCheck, X } from 'lucide-react';
import type { AuthSession, PublicStudentCard } from '../types/studyora';
import {
  claimStudentPasscode,
  loginAsAdmin,
  loginAsStudent,
  setupAdminPasscode,
} from '../utils/api';

export type AuthModalMode =
  | { type: 'admin-setup' }
  | { type: 'admin-login' }
  | { type: 'student-login'; student: PublicStudentCard }
  | null;

interface AuthModalProps {
  mode: AuthModalMode;
  onClose: () => void;
  onAuthenticated: (session: AuthSession) => void;
}

export function AuthModal({
  mode,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (mode) {
      setPasscode('');
      setConfirmPasscode('');
      setError('');
      setSubmitting(false);
    }
  }, [mode]);

  if (!mode) return null;

  const isSetupMode =
    mode.type === 'admin-setup' ||
    (mode.type === 'student-login' && !mode.student.hasPasscode);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setError('Please enter a passcode.');
      return;
    }
    if (isSetupMode && passcode.trim().length < 4) {
      setError('Passcode must be at least 4 characters.');
      return;
    }
    if (isSetupMode && passcode.trim() !== confirmPasscode.trim()) {
      setError('Passcodes do not match.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      let session: AuthSession;
      if (mode.type === 'admin-setup') {
        session = await setupAdminPasscode(passcode.trim());
      } else if (mode.type === 'admin-login') {
        session = await loginAsAdmin(passcode.trim());
      } else if (!mode.student.hasPasscode) {
        session = await claimStudentPasscode(mode.student.id, passcode.trim());
      } else {
        session = await loginAsStudent(mode.student.id, passcode.trim());
      }
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
      setSubmitting(false);
    }
  };

  const title =
    mode.type === 'admin-setup'
      ? 'Set Up Olivia Administrator Access'
      : mode.type === 'admin-login'
        ? 'Sign In as Olivia (Administrator)'
        : !mode.student.hasPasscode
          ? `Set Passcode for ${mode.student.name}`
          : `Sign In as ${mode.student.name}`;

  const subtitle =
    mode.type === 'admin-setup'
      ? 'Create your administrator passcode to unlock platform editing and the AI assistant.'
      : mode.type === 'admin-login'
        ? 'Enter your administrator passcode to manage subjects, chapters, and the AI assistant.'
        : !mode.student.hasPasscode
          ? 'Create a personal passcode so only you can access your learning space and progress.'
          : 'Enter your personal passcode to open your subjects and progress.';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172033]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F2] shadow-[0_20px_48px_rgba(23,32,51,0.18)] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E2E8F2] flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                mode.type === 'student-login'
                  ? 'bg-[#EBF2FE] text-[#2955B8]'
                  : 'bg-[#F1EDFD] text-[#624FD6]'
              }`}
            >
              {mode.type === 'student-login' ? (
                <UserCheck className="w-5 h-5" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2
                id="auth-modal-title"
                className="font-display text-lg font-semibold text-[#172033]"
              >
                {title}
              </h2>
              <p className="text-xs text-[#55637A] mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#55637A] hover:bg-[#F6F8FC] hover:text-[#172033] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="auth-passcode"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              {isSetupMode ? 'Choose Passcode' : 'Passcode'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-passcode"
                type="password"
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter passcode..."
                autoFocus
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
              />
            </div>
          </div>

          {isSetupMode && (
            <div>
              <label
                htmlFor="auth-passcode-confirm"
                className="block text-xs font-medium text-[#172033] mb-1.5"
              >
                Confirm Passcode
              </label>
              <input
                id="auth-passcode-confirm"
                type="password"
                value={confirmPasscode}
                onChange={(e) => {
                  setConfirmPasscode(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Re-enter passcode..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F2] bg-[#FAFBFD] text-sm text-[#172033] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6FE0]/30 focus:border-[#3B6FE0]"
              />
            </div>
          )}

          {error && (
            <p className="text-xs font-medium text-[#DC2626]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#E2E8F2] bg-white text-sm font-medium text-[#172033] hover:bg-[#F6F8FC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-[#3B6FE0] hover:bg-[#2955B8] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {submitting
                ? 'Verifying...'
                : isSetupMode
                  ? 'Save & Continue'
                  : 'Sign In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
