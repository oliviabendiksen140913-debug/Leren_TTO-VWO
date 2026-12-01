export type SubjectColorId =
  | 'soft-blue'
  | 'lavender'
  | 'periwinkle'
  | 'sky'
  | 'indigo'
  | 'slate-blue';

export type SubjectIconId =
  | 'book'
  | 'calculator'
  | 'flask'
  | 'globe'
  | 'compass'
  | 'atom'
  | 'code'
  | 'pen'
  | 'layers'
  | 'music';

export type AvatarTone = 'soft-blue' | 'lavender' | 'indigo';

export interface PublicStudentCard {
  id: string;
  name: string;
  studyLevel: string;
  avatarTone: AvatarTone;
  hasPasscode: boolean;
}

export interface StudentProfile {
  id: string;
  name: string;
  studyLevel: string;
  goal: string;
  avatarTone: AvatarTone;
  hasPasscode?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  id: string;
  studentId: string;
  name: string;
  code: string;
  description: string;
  color: SubjectColorId;
  icon: SubjectIconId;
  createdAt: string;
  updatedAt: string;
}

export interface Chapter {
  id: string;
  subjectId: string;
  studentId: string;
  order: number;
  title: string;
  description: string;
  learningObjectives: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StudyNote {
  id: string;
  chapterId: string;
  subjectId: string;
  studentId: string;
  title: string;
  content: string;
  keyTakeaways: string[];
  reviewed: boolean;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VocabItem {
  id: string;
  chapterId: string;
  subjectId: string;
  studentId: string;
  term: string;
  definition: string;
  example: string;
  mastered: boolean;
  createdAt: string;
  updatedAt: string;
}

export type QuestionType = 'multiple-choice' | 'open-answer';

export interface QuestionItem {
  id: string;
  prompt: string;
  type: QuestionType;
  options: string[];
  correctAnswer: string;
  points: number;
  hint: string;
  explanation: string;
}

export type ActivityKind = 'exercise' | 'test';

export interface ChapterActivity {
  id: string;
  chapterId: string;
  subjectId: string;
  studentId: string;
  kind: ActivityKind;
  order: number;
  title: string;
  description: string;
  passingScore: number;
  questions: QuestionItem[];
  createdAt: string;
  updatedAt: string;
}

export interface AnswerCorrection {
  questionId: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  pointsEarned: number;
  maxPoints: number;
}

export interface ActivityResult {
  id: string;
  activityId: string;
  kind: ActivityKind;
  chapterId: string;
  subjectId: string;
  studentId: string;
  activityTitle: string;
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  durationSeconds: number;
  answers: AnswerCorrection[];
  completedAt: string;
}

export type LevelRoute =
  | { level: 1 }
  | { level: 2; studentId: string }
  | { level: 3; studentId: string; subjectId: string }
  | {
      level: 4;
      studentId: string;
      subjectId: string;
      chapterId: string;
      tab?: 'exercises' | 'tests' | 'notes' | 'vocabulary';
    }
  | {
      level: 5;
      studentId: string;
      subjectId: string;
      chapterId: string;
      activityId: string;
      resultId?: string;
    };

export interface StudyoraDatabase {
  version: number;
  route: LevelRoute;
  students: StudentProfile[];
  subjects: Subject[];
  chapters: Chapter[];
  notes: StudyNote[];
  vocabulary: VocabItem[];
  activities: ChapterActivity[];
  results: ActivityResult[];
}

export interface AuthSession {
  role: 'admin' | 'student';
  displayName: string;
  studentId?: string;
  token: string;
}

export interface AiExecutedAction {
  tool: string;
  summary: string;
  studentId?: string;
  subjectId?: string;
  chapterId?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actions?: AiExecutedAction[];
  timestamp: string;
}

export interface StudentStats {
  subjectsCount: number;
  chaptersCount: number;
  completedActivitiesCount: number;
  totalActivitiesCount: number;
  averageScore: number | null;
}

export interface SubjectStats {
  chaptersCount: number;
  activitiesTotal: number;
  activitiesCompleted: number;
  notesTotal: number;
  notesReviewed: number;
  vocabTotal: number;
  vocabMastered: number;
  averageScore: number | null;
  completionPercent: number;
}

export interface ChapterStats {
  exercisesCount: number;
  exercisesCompleted: number;
  testsCount: number;
  testsCompleted: number;
  notesCount: number;
  notesReviewed: number;
  vocabCount: number;
  vocabMastered: number;
  completionPercent: number;
}
