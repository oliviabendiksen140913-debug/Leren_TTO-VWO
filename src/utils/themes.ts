import {
  Atom,
  BookOpen,
  Calculator,
  Code2,
  Compass,
  FlaskConical,
  Globe,
  Layers,
  Music,
  PenTool,
  type LucideIcon,
} from 'lucide-react';
import { SubjectColorId, SubjectIconId } from '../types/studyora';

export interface SubjectThemeStyle {
  id: SubjectColorId;
  label: string;
  iconBg: string;
  iconText: string;
  surfaceTint: string;
  progressFill: string;
  ringColor: string;
  swatchHex: string;
}

export const SUBJECT_THEMES: Record<SubjectColorId, SubjectThemeStyle> = {
  'soft-blue': {
    id: 'soft-blue',
    label: 'Soft Blue',
    iconBg: 'bg-[#EBF2FE]',
    iconText: 'text-[#2955B8]',
    surfaceTint: 'bg-[#F5F8FF]',
    progressFill: 'bg-[#3B6FE0]',
    ringColor: 'ring-[#3B6FE0]/25',
    swatchHex: '#3B6FE0',
  },
  lavender: {
    id: 'lavender',
    label: 'Soft Lavender',
    iconBg: 'bg-[#F1EDFD]',
    iconText: 'text-[#624FD6]',
    surfaceTint: 'bg-[#F8F6FE]',
    progressFill: 'bg-[#7464DF]',
    ringColor: 'ring-[#7464DF]/25',
    swatchHex: '#7464DF',
  },
  periwinkle: {
    id: 'periwinkle',
    label: 'Periwinkle',
    iconBg: 'bg-[#ECEFFE]',
    iconText: 'text-[#4355C9]',
    surfaceTint: 'bg-[#F5F7FE]',
    progressFill: 'bg-[#5468E7]',
    ringColor: 'ring-[#5468E7]/25',
    swatchHex: '#5468E7',
  },
  sky: {
    id: 'sky',
    label: 'Cerulean Sky',
    iconBg: 'bg-[#E7F4FC]',
    iconText: 'text-[#166B9E]',
    surfaceTint: 'bg-[#F3FAFE]',
    progressFill: 'bg-[#2889C6]',
    ringColor: 'ring-[#2889C6]/25',
    swatchHex: '#2889C6',
  },
  indigo: {
    id: 'indigo',
    label: 'Deep Indigo',
    iconBg: 'bg-[#EAE9FC]',
    iconText: 'text-[#4B44B8]',
    surfaceTint: 'bg-[#F5F4FE]',
    progressFill: 'bg-[#5E56D6]',
    ringColor: 'ring-[#5E56D6]/25',
    swatchHex: '#5E56D6',
  },
  'slate-blue': {
    id: 'slate-blue',
    label: 'Mist Slate',
    iconBg: 'bg-[#E9EFF7]',
    iconText: 'text-[#365173]',
    surfaceTint: 'bg-[#F4F7FB]',
    progressFill: 'bg-[#4C6B94]',
    ringColor: 'ring-[#4C6B94]/25',
    swatchHex: '#4C6B94',
  },
};

export const SUBJECT_ICONS: { id: SubjectIconId; label: string; Icon: LucideIcon }[] = [
  { id: 'book', label: 'Literature & Reading', Icon: BookOpen },
  { id: 'calculator', label: 'Mathematics', Icon: Calculator },
  { id: 'flask', label: 'Chemistry & Lab', Icon: FlaskConical },
  { id: 'atom', label: 'Physics & Science', Icon: Atom },
  { id: 'globe', label: 'Geography & History', Icon: Globe },
  { id: 'code', label: 'Computer Science', Icon: Code2 },
  { id: 'pen', label: 'Writing & Design', Icon: PenTool },
  { id: 'compass', label: 'Architecture & Logic', Icon: Compass },
  { id: 'layers', label: 'General Studies', Icon: Layers },
  { id: 'music', label: 'Arts & Music', Icon: Music },
];

export function getSubjectIcon(iconId: SubjectIconId): LucideIcon {
  return SUBJECT_ICONS.find((item) => item.id === iconId)?.Icon ?? BookOpen;
}
