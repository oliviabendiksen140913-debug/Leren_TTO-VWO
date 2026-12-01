import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import type {
  ActivityKind,
  ActivityResult,
  AnswerCorrection,
  AvatarTone,
  Chapter,
  ChapterActivity,
  PublicStudentCard,
  QuestionItem,
  StudentProfile,
  StudyNote,
  Subject,
  SubjectColorId,
  SubjectIconId,
  VocabItem,
} from '../src/types/studyora.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'studyora.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS admin_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    passcode_hash TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    study_level TEXT NOT NULL,
    goal TEXT NOT NULL,
    avatar_tone TEXT NOT NULL,
    passcode_hash TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS subjects (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    description TEXT NOT NULL,
    color TEXT NOT NULL,
    icon TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS chapters (
    id TEXT PRIMARY KEY,
    subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    learning_objectives_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    chapter_id TEXT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    key_takeaways_json TEXT NOT NULL,
    reviewed INTEGER NOT NULL DEFAULT 0,
    reviewed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS vocabulary (
    id TEXT PRIMARY KEY,
    chapter_id TEXT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    term TEXT NOT NULL,
    definition TEXT NOT NULL,
    example TEXT NOT NULL,
    mastered INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS activities (
    id TEXT PRIMARY KEY,
    chapter_id TEXT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    passing_score INTEGER NOT NULL,
    questions_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS results (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    chapter_id TEXT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    activity_title TEXT NOT NULL,
    score INTEGER NOT NULL,
    max_score INTEGER NOT NULL,
    percentage INTEGER NOT NULL,
    passed INTEGER NOT NULL,
    duration_seconds INTEGER NOT NULL,
    answers_json TEXT NOT NULL,
    completed_at TEXT NOT NULL
  );
`);

export function createDbId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapStudentRow(row: Record<string, unknown>): StudentProfile {
  return {
    id: String(row.id),
    name: String(row.name),
    studyLevel: String(row.study_level),
    goal: String(row.goal),
    avatarTone: String(row.avatar_tone) as AvatarTone,
    hasPasscode: Boolean(row.passcode_hash),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapSubjectRow(row: Record<string, unknown>): Subject {
  return {
    id: String(row.id),
    studentId: String(row.student_id),
    name: String(row.name),
    code: String(row.code),
    description: String(row.description),
    color: String(row.color) as SubjectColorId,
    icon: String(row.icon) as SubjectIconId,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapChapterRow(row: Record<string, unknown>): Chapter {
  return {
    id: String(row.id),
    subjectId: String(row.subject_id),
    studentId: String(row.student_id),
    order: Number(row.sort_order),
    title: String(row.title),
    description: String(row.description),
    learningObjectives: safeJsonParse<string[]>(row.learning_objectives_json, []),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapNoteRow(row: Record<string, unknown>): StudyNote {
  return {
    id: String(row.id),
    chapterId: String(row.chapter_id),
    subjectId: String(row.subject_id),
    studentId: String(row.student_id),
    title: String(row.title),
    content: String(row.content),
    keyTakeaways: safeJsonParse<string[]>(row.key_takeaways_json, []),
    reviewed: Boolean(row.reviewed),
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : undefined,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapVocabRow(row: Record<string, unknown>): VocabItem {
  return {
    id: String(row.id),
    chapterId: String(row.chapter_id),
    subjectId: String(row.subject_id),
    studentId: String(row.student_id),
    term: String(row.term),
    definition: String(row.definition),
    example: String(row.example),
    mastered: Boolean(row.mastered),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapActivityRow(row: Record<string, unknown>): ChapterActivity {
  return {
    id: String(row.id),
    chapterId: String(row.chapter_id),
    subjectId: String(row.subject_id),
    studentId: String(row.student_id),
    kind: String(row.kind) as ActivityKind,
    order: Number(row.sort_order),
    title: String(row.title),
    description: String(row.description),
    passingScore: Number(row.passing_score),
    questions: safeJsonParse<QuestionItem[]>(row.questions_json, []),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapResultRow(row: Record<string, unknown>): ActivityResult {
  return {
    id: String(row.id),
    activityId: String(row.activity_id),
    kind: String(row.kind) as ActivityKind,
    chapterId: String(row.chapter_id),
    subjectId: String(row.subject_id),
    studentId: String(row.student_id),
    activityTitle: String(row.activity_title),
    score: Number(row.score),
    maxScore: Number(row.max_score),
    percentage: Number(row.percentage),
    passed: Boolean(row.passed),
    durationSeconds: Number(row.duration_seconds),
    answers: safeJsonParse<AnswerCorrection[]>(row.answers_json, []),
    completedAt: String(row.completed_at),
  };
}

export function getPublicStudentCards(): PublicStudentCard[] {
  const rows = db
    .prepare(
      'SELECT id, name, study_level, avatar_tone, passcode_hash FROM students ORDER BY created_at ASC',
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    studyLevel: String(row.study_level),
    avatarTone: String(row.avatar_tone) as AvatarTone,
    hasPasscode: Boolean(row.passcode_hash),
  }));
}

export function getWorkspaceForRole(role: 'admin' | 'student', studentId?: string) {
  if (role === 'admin') {
    const students = (
      db.prepare('SELECT * FROM students ORDER BY created_at ASC').all() as Array<
        Record<string, unknown>
      >
    ).map(mapStudentRow);
    const subjects = (
      db.prepare('SELECT * FROM subjects ORDER BY updated_at DESC').all() as Array<
        Record<string, unknown>
      >
    ).map(mapSubjectRow);
    const chapters = (
      db.prepare('SELECT * FROM chapters ORDER BY sort_order ASC').all() as Array<
        Record<string, unknown>
      >
    ).map(mapChapterRow);
    const notes = (
      db.prepare('SELECT * FROM notes ORDER BY updated_at DESC').all() as Array<
        Record<string, unknown>
      >
    ).map(mapNoteRow);
    const vocabulary = (
      db.prepare('SELECT * FROM vocabulary ORDER BY created_at ASC').all() as Array<
        Record<string, unknown>
      >
    ).map(mapVocabRow);
    const activities = (
      db.prepare('SELECT * FROM activities ORDER BY sort_order ASC').all() as Array<
        Record<string, unknown>
      >
    ).map(mapActivityRow);
    const results = (
      db.prepare('SELECT * FROM results ORDER BY completed_at DESC').all() as Array<
        Record<string, unknown>
      >
    ).map(mapResultRow);

    return {
      students,
      subjects,
      chapters,
      notes,
      vocabulary,
      activities,
      results,
    };
  }

  const targetId = studentId ?? '';
  const students = (
    db.prepare('SELECT * FROM students WHERE id = ?').all(targetId) as Array<
      Record<string, unknown>
    >
  ).map(mapStudentRow);
  const subjects = (
    db
      .prepare('SELECT * FROM subjects WHERE student_id = ? ORDER BY updated_at DESC')
      .all(targetId) as Array<Record<string, unknown>>
  ).map(mapSubjectRow);
  const chapters = (
    db
      .prepare('SELECT * FROM chapters WHERE student_id = ? ORDER BY sort_order ASC')
      .all(targetId) as Array<Record<string, unknown>>
  ).map(mapChapterRow);
  const notes = (
    db
      .prepare('SELECT * FROM notes WHERE student_id = ? ORDER BY updated_at DESC')
      .all(targetId) as Array<Record<string, unknown>>
  ).map(mapNoteRow);
  const vocabulary = (
    db
      .prepare('SELECT * FROM vocabulary WHERE student_id = ? ORDER BY created_at ASC')
      .all(targetId) as Array<Record<string, unknown>>
  ).map(mapVocabRow);
  const activities = (
    db
      .prepare('SELECT * FROM activities WHERE student_id = ? ORDER BY sort_order ASC')
      .all(targetId) as Array<Record<string, unknown>>
  ).map(mapActivityRow);
  const results = (
    db
      .prepare('SELECT * FROM results WHERE student_id = ? ORDER BY completed_at DESC')
      .all(targetId) as Array<Record<string, unknown>>
  ).map(mapResultRow);

  return {
    students,
    subjects,
    chapters,
    notes,
    vocabulary,
    activities,
    results,
  };
}
