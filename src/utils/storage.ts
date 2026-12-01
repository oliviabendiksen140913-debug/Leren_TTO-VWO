import type {
  ChapterStats,
  StudentStats,
  StudyoraDatabase,
  SubjectStats,
} from '../types/studyora';

export function createId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${random}`;
}

export function createEmptyDatabase(): StudyoraDatabase {
  return {
    version: 2,
    route: { level: 1 },
    students: [],
    subjects: [],
    chapters: [],
    notes: [],
    vocabulary: [],
    activities: [],
    results: [],
  };
}

export function computeStudentStats(
  studentId: string,
  db: StudyoraDatabase,
): StudentStats {
  const subjects = db.subjects.filter((s) => s.studentId === studentId);
  const chapters = db.chapters.filter((c) => c.studentId === studentId);
  const activities = db.activities.filter((a) => a.studentId === studentId);
  const results = db.results.filter((r) => r.studentId === studentId);
  const completedIds = new Set(results.map((r) => r.activityId));

  const averageScore =
    results.length > 0
      ? Math.round(results.reduce((acc, r) => acc + r.percentage, 0) / results.length)
      : null;

  return {
    subjectsCount: subjects.length,
    chaptersCount: chapters.length,
    completedActivitiesCount: completedIds.size,
    totalActivitiesCount: activities.length,
    averageScore,
  };
}

export function computeSubjectStats(
  subjectId: string,
  db: StudyoraDatabase,
): SubjectStats {
  const chapters = db.chapters.filter((c) => c.subjectId === subjectId);
  const activities = db.activities.filter((a) => a.subjectId === subjectId);
  const notes = db.notes.filter((n) => n.subjectId === subjectId);
  const vocab = db.vocabulary.filter((v) => v.subjectId === subjectId);
  const results = db.results.filter((r) => r.subjectId === subjectId);

  const completedActivityIds = new Set(results.map((r) => r.activityId));
  const notesReviewed = notes.filter((n) => n.reviewed).length;
  const vocabMastered = vocab.filter((v) => v.mastered).length;

  const totalUnits = activities.length + notes.length + vocab.length;
  const doneUnits = completedActivityIds.size + notesReviewed + vocabMastered;
  const completionPercent =
    totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0;

  const averageScore =
    results.length > 0
      ? Math.round(results.reduce((acc, r) => acc + r.percentage, 0) / results.length)
      : null;

  return {
    chaptersCount: chapters.length,
    activitiesTotal: activities.length,
    activitiesCompleted: completedActivityIds.size,
    notesTotal: notes.length,
    notesReviewed,
    vocabTotal: vocab.length,
    vocabMastered,
    averageScore,
    completionPercent,
  };
}

export function computeChapterStats(
  chapterId: string,
  db: StudyoraDatabase,
): ChapterStats {
  const activities = db.activities.filter((a) => a.chapterId === chapterId);
  const exercises = activities.filter((a) => a.kind === 'exercise');
  const tests = activities.filter((a) => a.kind === 'test');
  const notes = db.notes.filter((n) => n.chapterId === chapterId);
  const vocab = db.vocabulary.filter((v) => v.chapterId === chapterId);
  const results = db.results.filter((r) => r.chapterId === chapterId);

  const completedIds = new Set(results.map((r) => r.activityId));
  const exercisesCompleted = exercises.filter((e) => completedIds.has(e.id)).length;
  const testsCompleted = tests.filter((t) => completedIds.has(t.id)).length;
  const notesReviewed = notes.filter((n) => n.reviewed).length;
  const vocabMastered = vocab.filter((v) => v.mastered).length;

  const totalUnits = activities.length + notes.length + vocab.length;
  const doneUnits = exercisesCompleted + testsCompleted + notesReviewed + vocabMastered;
  const completionPercent =
    totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0;

  return {
    exercisesCount: exercises.length,
    exercisesCompleted,
    testsCount: tests.length,
    testsCompleted,
    notesCount: notes.length,
    notesReviewed,
    vocabCount: vocab.length,
    vocabMastered,
    completionPercent,
  };
}

export function formatShortDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'ST';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
