import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  executeBatchAiActions,
  getAiProviderStatus,
  runAiAssistantChat,
  type RawBatchAction,
} from './server/aiAssistant.ts';
import {
  type AuthedRequest,
  claimInitialAdminPasscode,
  getAdminAuthStatus,
  hashPassword,
  requireAdmin,
  requireAuth,
  signSessionToken,
  verifyAdminPasscode,
  verifyPasswordHash,
} from './server/auth.ts';
import {
  createDbId,
  db,
  getPublicStudentCards,
  getWorkspaceForRole,
} from './server/db.ts';
import type {
  ActivityKind,
  AvatarTone,
  QuestionItem,
  SubjectColorId,
  SubjectIconId,
} from './src/types/studyora.ts';

dotenv.config();

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // --- AUTH & STATUS ROUTES ---

  app.get('/api/auth/status', (_req, res) => {
    const adminStatus = getAdminAuthStatus();
    const aiStatus = getAiProviderStatus();
    const students = getPublicStudentCards();
    res.json({
      adminClaimed: adminStatus.adminClaimed,
      hasEnvPasscode: adminStatus.hasEnvPasscode,
      aiConfigured: aiStatus.aiConfigured,
      aiProvider: aiStatus.aiProvider,
      students,
    });
  });

  app.post('/api/auth/admin/setup', (req, res) => {
    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 4) {
      res
        .status(400)
        .json({ error: 'Administrator passcode must be at least 4 characters.' });
      return;
    }
    const ok = claimInitialAdminPasscode(passcode);
    if (!ok) {
      res.status(409).json({
        error: 'Administrator passcode is already configured.',
      });
      return;
    }
    const token = signSessionToken({
      role: 'admin',
      displayName: 'Olivia',
    });
    res.json({
      session: {
        role: 'admin',
        displayName: 'Olivia',
        token,
      },
    });
  });

  app.post('/api/auth/admin/login', (req, res) => {
    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    if (!verifyAdminPasscode(passcode)) {
      res.status(401).json({ error: 'Incorrect administrator passcode.' });
      return;
    }
    const token = signSessionToken({
      role: 'admin',
      displayName: 'Olivia',
    });
    res.json({
      session: {
        role: 'admin',
        displayName: 'Olivia',
        token,
      },
    });
  });

  app.post('/api/auth/student/claim', (req, res) => {
    const studentId =
      typeof req.body?.studentId === 'string' ? req.body.studentId.trim() : '';
    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

    if (!studentId || passcode.length < 4) {
      res.status(400).json({
        error: 'Student ID and a passcode of at least 4 characters are required.',
      });
      return;
    }

    const row = db
      .prepare('SELECT id, name, passcode_hash FROM students WHERE id = ?')
      .get(studentId) as
      | { id: string; name: string; passcode_hash: string | null }
      | undefined;

    if (!row) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    if (row.passcode_hash) {
      res.status(409).json({
        error: 'This student profile already has a passcode. Please sign in.',
      });
      return;
    }

    const hashed = hashPassword(passcode);
    db.prepare(
      'UPDATE students SET passcode_hash = ?, updated_at = ? WHERE id = ?',
    ).run(hashed, new Date().toISOString(), studentId);

    const token = signSessionToken({
      role: 'student',
      studentId: row.id,
      displayName: row.name,
    });
    res.json({
      session: {
        role: 'student',
        studentId: row.id,
        displayName: row.name,
        token,
      },
    });
  });

  app.post('/api/auth/student/login', (req, res) => {
    const studentId =
      typeof req.body?.studentId === 'string' ? req.body.studentId.trim() : '';
    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

    if (!studentId || !passcode) {
      res.status(400).json({ error: 'Student ID and passcode are required.' });
      return;
    }

    const row = db
      .prepare('SELECT id, name, passcode_hash FROM students WHERE id = ?')
      .get(studentId) as
      | { id: string; name: string; passcode_hash: string | null }
      | undefined;

    if (!row) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    if (!row.passcode_hash || !verifyPasswordHash(passcode, row.passcode_hash)) {
      res.status(401).json({ error: 'Incorrect student passcode.' });
      return;
    }

    const token = signSessionToken({
      role: 'student',
      studentId: row.id,
      displayName: row.name,
    });
    res.json({
      session: {
        role: 'student',
        studentId: row.id,
        displayName: row.name,
        token,
      },
    });
  });

  // --- WORKSPACE READ (ROLE-SCOPED) ---

  app.get('/api/workspace', requireAuth, (req: AuthedRequest, res) => {
    const auth = req.auth!;
    const workspace = getWorkspaceForRole(auth.role, auth.studentId);
    res.json({ workspace });
  });

  // --- ADMIN-ONLY PLATFORM MANAGEMENT ROUTES (OLIVIA ONLY) ---

  app.post('/api/students', requireAdmin, (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const studyLevel =
      typeof req.body?.studyLevel === 'string'
        ? req.body.studyLevel.trim() || 'Student'
        : 'Student';
    const goal = typeof req.body?.goal === 'string' ? req.body.goal.trim() : '';
    const avatarTone: AvatarTone =
      req.body?.avatarTone === 'lavender' || req.body?.avatarTone === 'indigo'
        ? req.body.avatarTone
        : 'soft-blue';
    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

    if (!name) {
      res.status(400).json({ error: 'Student name is required.' });
      return;
    }
    if (passcode && passcode.length < 4) {
      res
        .status(400)
        .json({ error: 'Student passcode must be at least 4 characters.' });
      return;
    }

    const id = createDbId('stu');
    const now = new Date().toISOString();
    const passcodeHash = passcode ? hashPassword(passcode) : null;

    db.prepare(
      `INSERT INTO students (id, name, study_level, goal, avatar_tone, passcode_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, name, studyLevel, goal, avatarTone, passcodeHash, now, now);

    res.status(201).json({ id });
  });

  app.put('/api/students/:id', requireAdmin, (req, res) => {
    const studentId = req.params.id;
    const existing = db
      .prepare('SELECT id FROM students WHERE id = ?')
      .get(studentId);
    if (!existing) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const studyLevel =
      typeof req.body?.studyLevel === 'string'
        ? req.body.studyLevel.trim() || 'Student'
        : 'Student';
    const goal = typeof req.body?.goal === 'string' ? req.body.goal.trim() : '';
    const avatarTone: AvatarTone =
      req.body?.avatarTone === 'lavender' || req.body?.avatarTone === 'indigo'
        ? req.body.avatarTone
        : 'soft-blue';
    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

    if (!name) {
      res.status(400).json({ error: 'Student name is required.' });
      return;
    }
    if (passcode && passcode.length < 4) {
      res
        .status(400)
        .json({ error: 'Student passcode must be at least 4 characters.' });
      return;
    }

    const now = new Date().toISOString();
    if (passcode) {
      db.prepare(
        `UPDATE students SET name = ?, study_level = ?, goal = ?, avatar_tone = ?, passcode_hash = ?, updated_at = ? WHERE id = ?`,
      ).run(
        name,
        studyLevel,
        goal,
        avatarTone,
        hashPassword(passcode),
        now,
        studentId,
      );
    } else {
      db.prepare(
        `UPDATE students SET name = ?, study_level = ?, goal = ?, avatar_tone = ?, updated_at = ? WHERE id = ?`,
      ).run(name, studyLevel, goal, avatarTone, now, studentId);
    }

    res.json({ ok: true });
  });

  app.delete('/api/students/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM students WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/subjects', requireAdmin, (req, res) => {
    const studentId =
      typeof req.body?.studentId === 'string' ? req.body.studentId.trim() : '';
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!studentId || !name) {
      res.status(400).json({ error: 'studentId and subject name are required.' });
      return;
    }
    const studentExists = db
      .prepare('SELECT id FROM students WHERE id = ?')
      .get(studentId);
    if (!studentExists) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    const id = createDbId('subj');
    const now = new Date().toISOString();
    const code =
      typeof req.body?.code === 'string' ? req.body.code.trim().slice(0, 20) : '';
    const description =
      typeof req.body?.description === 'string'
        ? req.body.description.trim()
        : '';
    const color = (req.body?.color as SubjectColorId) || 'soft-blue';
    const icon = (req.body?.icon as SubjectIconId) || 'book';

    db.prepare(
      `INSERT INTO subjects (id, student_id, name, code, description, color, icon, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, studentId, name, code, description, color, icon, now, now);

    res.status(201).json({ id });
  });

  app.put('/api/subjects/:id', requireAdmin, (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Subject name is required.' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE subjects SET name = ?, code = ?, description = ?, color = ?, icon = ?, updated_at = ? WHERE id = ?`,
    ).run(
      name,
      typeof req.body?.code === 'string' ? req.body.code.trim().slice(0, 20) : '',
      typeof req.body?.description === 'string'
        ? req.body.description.trim()
        : '',
      String(req.body?.color || 'soft-blue'),
      String(req.body?.icon || 'book'),
      now,
      req.params.id,
    );
    res.json({ ok: true });
  });

  app.delete('/api/subjects/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM subjects WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/chapters', requireAdmin, (req, res) => {
    const subjectId =
      typeof req.body?.subjectId === 'string' ? req.body.subjectId.trim() : '';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!subjectId || !title) {
      res.status(400).json({ error: 'subjectId and chapter title are required.' });
      return;
    }

    const subj = db
      .prepare('SELECT id, student_id FROM subjects WHERE id = ?')
      .get(subjectId) as { id: string; student_id: string } | undefined;
    if (!subj) {
      res.status(404).json({ error: 'Subject not found.' });
      return;
    }

    const maxRow = db
      .prepare('SELECT MAX(sort_order) as maxOrder FROM chapters WHERE subject_id = ?')
      .get(subjectId) as { maxOrder: number | null };
    const nextOrder = (maxRow?.maxOrder ?? 0) + 1;
    const objectives = Array.isArray(req.body?.learningObjectives)
      ? req.body.learningObjectives
          .filter((o: unknown): o is string => typeof o === 'string' && o.trim().length > 0)
          .map((o: string) => o.trim())
      : [];

    const id = createDbId('chap');
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO chapters (id, subject_id, student_id, sort_order, title, description, learning_objectives_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      subjectId,
      subj.student_id,
      nextOrder,
      title,
      typeof req.body?.description === 'string'
        ? req.body.description.trim()
        : '',
      JSON.stringify(objectives),
      now,
      now,
    );

    res.status(201).json({ id });
  });

  app.put('/api/chapters/:id', requireAdmin, (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!title) {
      res.status(400).json({ error: 'Chapter title is required.' });
      return;
    }
    const objectives = Array.isArray(req.body?.learningObjectives)
      ? req.body.learningObjectives
          .filter((o: unknown): o is string => typeof o === 'string' && o.trim().length > 0)
          .map((o: string) => o.trim())
      : [];
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE chapters SET title = ?, description = ?, learning_objectives_json = ?, updated_at = ? WHERE id = ?`,
    ).run(
      title,
      typeof req.body?.description === 'string'
        ? req.body.description.trim()
        : '',
      JSON.stringify(objectives),
      now,
      req.params.id,
    );
    res.json({ ok: true });
  });

  app.post('/api/chapters/:id/move', requireAdmin, (req, res) => {
    const direction = req.body?.direction === 'up' ? 'up' : 'down';
    const target = db
      .prepare('SELECT id, subject_id FROM chapters WHERE id = ?')
      .get(req.params.id) as { id: string; subject_id: string } | undefined;
    if (!target) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }

    const list = db
      .prepare('SELECT id FROM chapters WHERE subject_id = ? ORDER BY sort_order ASC')
      .all(target.subject_id) as Array<{ id: string }>;
    const idx = list.findIndex((c) => c.id === target.id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx !== -1 && swapIdx >= 0 && swapIdx < list.length) {
      const reordered = [...list];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(swapIdx, 0, moved);
      const stmt = db.prepare('UPDATE chapters SET sort_order = ? WHERE id = ?');
      reordered.forEach((c, i) => stmt.run(i + 1, c.id));
    }
    res.json({ ok: true });
  });

  app.delete('/api/chapters/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM chapters WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/activities', requireAdmin, (req, res) => {
    const chapterId =
      typeof req.body?.chapterId === 'string' ? req.body.chapterId.trim() : '';
    const kind: ActivityKind =
      req.body?.kind === 'test' ? 'test' : 'exercise';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const questions = Array.isArray(req.body?.questions)
      ? (req.body.questions as QuestionItem[])
      : [];

    if (!chapterId || !title || questions.length === 0) {
      res
        .status(400)
        .json({ error: 'chapterId, title, and questions are required.' });
      return;
    }

    const chap = db
      .prepare('SELECT id, subject_id, student_id FROM chapters WHERE id = ?')
      .get(chapterId) as
      | { id: string; subject_id: string; student_id: string }
      | undefined;
    if (!chap) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }

    const maxRow = db
      .prepare(
        'SELECT MAX(sort_order) as maxOrder FROM activities WHERE chapter_id = ? AND kind = ?',
      )
      .get(chapterId, kind) as { maxOrder: number | null };
    const nextOrder = (maxRow?.maxOrder ?? 0) + 1;

    const id = createDbId('act');
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO activities (id, chapter_id, subject_id, student_id, kind, sort_order, title, description, passing_score, questions_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      chapterId,
      chap.subject_id,
      chap.student_id,
      kind,
      nextOrder,
      title,
      typeof req.body?.description === 'string'
        ? req.body.description.trim()
        : '',
      Math.max(1, Math.min(100, Number(req.body?.passingScore) || 70)),
      JSON.stringify(questions),
      now,
      now,
    );

    res.status(201).json({ id });
  });

  app.put('/api/activities/:id', requireAdmin, (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const questions = Array.isArray(req.body?.questions)
      ? (req.body.questions as QuestionItem[])
      : [];
    if (!title || questions.length === 0) {
      res.status(400).json({ error: 'Title and questions are required.' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE activities SET title = ?, description = ?, passing_score = ?, questions_json = ?, updated_at = ? WHERE id = ?`,
    ).run(
      title,
      typeof req.body?.description === 'string'
        ? req.body.description.trim()
        : '',
      Math.max(1, Math.min(100, Number(req.body?.passingScore) || 70)),
      JSON.stringify(questions),
      now,
      req.params.id,
    );
    res.json({ ok: true });
  });

  app.post('/api/activities/:id/move', requireAdmin, (req, res) => {
    const direction = req.body?.direction === 'up' ? 'up' : 'down';
    const target = db
      .prepare('SELECT id, chapter_id, kind FROM activities WHERE id = ?')
      .get(req.params.id) as
      | { id: string; chapter_id: string; kind: string }
      | undefined;
    if (!target) {
      res.status(404).json({ error: 'Activity not found.' });
      return;
    }

    const list = db
      .prepare(
        'SELECT id FROM activities WHERE chapter_id = ? AND kind = ? ORDER BY sort_order ASC',
      )
      .all(target.chapter_id, target.kind) as Array<{ id: string }>;
    const idx = list.findIndex((a) => a.id === target.id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx !== -1 && swapIdx >= 0 && swapIdx < list.length) {
      const reordered = [...list];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(swapIdx, 0, moved);
      const stmt = db.prepare(
        'UPDATE activities SET sort_order = ? WHERE id = ?',
      );
      reordered.forEach((a, i) => stmt.run(i + 1, a.id));
    }
    res.json({ ok: true });
  });

  app.delete('/api/activities/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM activities WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/notes', requireAdmin, (req, res) => {
    const chapterId =
      typeof req.body?.chapterId === 'string' ? req.body.chapterId.trim() : '';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const content =
      typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    if (!chapterId || !title || !content) {
      res
        .status(400)
        .json({ error: 'chapterId, title, and content are required.' });
      return;
    }

    const chap = db
      .prepare('SELECT id, subject_id, student_id FROM chapters WHERE id = ?')
      .get(chapterId) as
      | { id: string; subject_id: string; student_id: string }
      | undefined;
    if (!chap) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }

    const keyTakeaways = Array.isArray(req.body?.keyTakeaways)
      ? req.body.keyTakeaways.filter(
          (k: unknown): k is string => typeof k === 'string' && k.trim().length > 0,
        )
      : [];
    const id = createDbId('note');
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO notes (id, chapter_id, subject_id, student_id, title, content, key_takeaways_json, reviewed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    ).run(
      id,
      chapterId,
      chap.subject_id,
      chap.student_id,
      title,
      content,
      JSON.stringify(keyTakeaways),
      now,
      now,
    );
    res.status(201).json({ id });
  });

  app.put('/api/notes/:id', requireAdmin, (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const content =
      typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    if (!title || !content) {
      res.status(400).json({ error: 'Title and content are required.' });
      return;
    }
    const keyTakeaways = Array.isArray(req.body?.keyTakeaways)
      ? req.body.keyTakeaways.filter(
          (k: unknown): k is string => typeof k === 'string' && k.trim().length > 0,
        )
      : [];
    db.prepare(
      `UPDATE notes SET title = ?, content = ?, key_takeaways_json = ?, updated_at = ? WHERE id = ?`,
    ).run(
      title,
      content,
      JSON.stringify(keyTakeaways),
      new Date().toISOString(),
      req.params.id,
    );
    res.json({ ok: true });
  });

  app.delete('/api/notes/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/vocab', requireAdmin, (req, res) => {
    const chapterId =
      typeof req.body?.chapterId === 'string' ? req.body.chapterId.trim() : '';
    const term = typeof req.body?.term === 'string' ? req.body.term.trim() : '';
    const definition =
      typeof req.body?.definition === 'string' ? req.body.definition.trim() : '';
    if (!chapterId || !term || !definition) {
      res
        .status(400)
        .json({ error: 'chapterId, term, and definition are required.' });
      return;
    }

    const chap = db
      .prepare('SELECT id, subject_id, student_id FROM chapters WHERE id = ?')
      .get(chapterId) as
      | { id: string; subject_id: string; student_id: string }
      | undefined;
    if (!chap) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }

    const id = createDbId('voc');
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO vocabulary (id, chapter_id, subject_id, student_id, term, definition, example, mastered, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    ).run(
      id,
      chapterId,
      chap.subject_id,
      chap.student_id,
      term,
      definition,
      typeof req.body?.example === 'string' ? req.body.example.trim() : '',
      now,
      now,
    );
    res.status(201).json({ id });
  });

  app.put('/api/vocab/:id', requireAdmin, (req, res) => {
    const term = typeof req.body?.term === 'string' ? req.body.term.trim() : '';
    const definition =
      typeof req.body?.definition === 'string' ? req.body.definition.trim() : '';
    if (!term || !definition) {
      res.status(400).json({ error: 'Term and definition are required.' });
      return;
    }
    db.prepare(
      `UPDATE vocabulary SET term = ?, definition = ?, example = ?, updated_at = ? WHERE id = ?`,
    ).run(
      term,
      definition,
      typeof req.body?.example === 'string' ? req.body.example.trim() : '',
      new Date().toISOString(),
      req.params.id,
    );
    res.json({ ok: true });
  });

  app.delete('/api/vocab/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM vocabulary WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // --- STUDENT PROGRESS ROUTES (ADMIN OR OWNING STUDENT ONLY) ---

  app.post(
    '/api/notes/:id/toggle-review',
    requireAuth,
    (req: AuthedRequest, res) => {
      const note = db
        .prepare('SELECT id, student_id, reviewed FROM notes WHERE id = ?')
        .get(req.params.id) as
        | { id: string; student_id: string; reviewed: number }
        | undefined;
      if (!note) {
        res.status(404).json({ error: 'Note not found.' });
        return;
      }
      if (
        req.auth?.role !== 'admin' &&
        req.auth?.studentId !== note.student_id
      ) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }
      const next = note.reviewed ? 0 : 1;
      const now = new Date().toISOString();
      db.prepare(
        'UPDATE notes SET reviewed = ?, reviewed_at = ?, updated_at = ? WHERE id = ?',
      ).run(next, next ? now : null, now, note.id);
      res.json({ reviewed: Boolean(next) });
    },
  );

  app.post(
    '/api/vocab/:id/toggle-mastered',
    requireAuth,
    (req: AuthedRequest, res) => {
      const vocab = db
        .prepare('SELECT id, student_id, mastered FROM vocabulary WHERE id = ?')
        .get(req.params.id) as
        | { id: string; student_id: string; mastered: number }
        | undefined;
      if (!vocab) {
        res.status(404).json({ error: 'Vocabulary term not found.' });
        return;
      }
      if (
        req.auth?.role !== 'admin' &&
        req.auth?.studentId !== vocab.student_id
      ) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }
      const next = vocab.mastered ? 0 : 1;
      db.prepare(
        'UPDATE vocabulary SET mastered = ?, updated_at = ? WHERE id = ?',
      ).run(next, new Date().toISOString(), vocab.id);
      res.json({ mastered: Boolean(next) });
    },
  );

  app.post('/api/results', requireAuth, (req: AuthedRequest, res) => {
    const activityId =
      typeof req.body?.activityId === 'string' ? req.body.activityId.trim() : '';
    const act = db
      .prepare(
        'SELECT id, kind, chapter_id, subject_id, student_id, title, passing_score, questions_json FROM activities WHERE id = ?',
      )
      .get(activityId) as
      | {
          id: string;
          kind: ActivityKind;
          chapter_id: string;
          subject_id: string;
          student_id: string;
          title: string;
          passing_score: number;
          questions_json: string;
        }
      | undefined;

    if (!act) {
      res.status(404).json({ error: 'Exercise or test not found.' });
      return;
    }
    if (
      req.auth?.role !== 'admin' &&
      req.auth?.studentId !== act.student_id
    ) {
      res.status(403).json({
        error: 'Students can only submit results for their own profile.',
      });
      return;
    }

    const submittedAnswers =
      req.body?.answers &&
      typeof req.body.answers === 'object' &&
      !Array.isArray(req.body.answers)
        ? (req.body.answers as Record<string, unknown>)
        : {};
    const durationSeconds = Math.max(
      1,
      Math.round(Number(req.body?.durationSeconds) || 1),
    );

    const questions = JSON.parse(act.questions_json) as QuestionItem[];
    let score = 0;
    let maxScore = 0;

    const corrections = questions.map((q) => {
      const rawVal = Object.prototype.hasOwnProperty.call(submittedAnswers, q.id)
        ? submittedAnswers[q.id]
        : '';
      const userAnswer = typeof rawVal === 'string' ? rawVal.trim() : '';
      const expected = q.correctAnswer.trim();
      const isCorrect =
        userAnswer.length > 0 &&
        userAnswer.toLowerCase() === expected.toLowerCase();
      maxScore += q.points;
      const pointsEarned = isCorrect ? q.points : 0;
      score += pointsEarned;

      return {
        questionId: q.id,
        userAnswer,
        correctAnswer: q.correctAnswer,
        isCorrect,
        pointsEarned,
        maxPoints: q.points,
      };
    });

    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    const passed = percentage >= act.passing_score;
    const id = createDbId('res');
    const completedAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO results (id, activity_id, kind, chapter_id, subject_id, student_id, activity_title, score, max_score, percentage, passed, duration_seconds, answers_json, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      act.id,
      act.kind,
      act.chapter_id,
      act.subject_id,
      act.student_id,
      act.title,
      score,
      maxScore,
      percentage,
      passed ? 1 : 0,
      durationSeconds,
      JSON.stringify(corrections),
      completedAt,
    );

    res.status(201).json({
      result: {
        id,
        activityId: act.id,
        kind: act.kind,
        chapterId: act.chapter_id,
        subjectId: act.subject_id,
        studentId: act.student_id,
        activityTitle: act.title,
        score,
        maxScore,
        percentage,
        passed,
        durationSeconds,
        answers: corrections,
        completedAt,
      },
    });
  });

  // --- AI ASSISTANT ROUTE (STRICTLY ADMIN OLIVIA ONLY) ---

  app.post('/api/ai/chat', requireAdmin, async (req: AuthedRequest, res) => {
    const message =
      typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const history = Array.isArray(req.body?.history)
      ? req.body.history.filter(
          (item: unknown): item is { role: 'user' | 'assistant'; text: string } =>
            Boolean(item) &&
            typeof item === 'object' &&
            ((item as { role?: string }).role === 'user' ||
              (item as { role?: string }).role === 'assistant') &&
            typeof (item as { text?: unknown }).text === 'string',
        )
      : [];

    const context =
      req.body?.context && typeof req.body.context === 'object'
        ? {
            activeStudentId:
              typeof req.body.context.activeStudentId === 'string'
                ? req.body.context.activeStudentId
                : null,
            activeSubjectId:
              typeof req.body.context.activeSubjectId === 'string'
                ? req.body.context.activeSubjectId
                : null,
            activeChapterId:
              typeof req.body.context.activeChapterId === 'string'
                ? req.body.context.activeChapterId
                : null,
          }
        : {};

    try {
      const outcome = await runAiAssistantChat({ message, history, context });
      const updatedWorkspace = getWorkspaceForRole('admin');
      res.json({
        reply: outcome.reply,
        actions: outcome.actions,
        provider: outcome.provider,
        workspace: updatedWorkspace,
      });
    } catch (error) {
      const errMessage =
        error instanceof Error ? error.message : 'AI assistant error occurred.';
      const statusCode = errMessage.includes('No free AI API key is configured')
        ? 503
        : 500;
      res.status(statusCode).json({ error: errMessage });
    }
  });

  app.post('/api/ai/execute', requireAdmin, (req, res) => {
    const rawActions = Array.isArray(req.body?.actions)
      ? (req.body.actions as RawBatchAction[])
      : [];

    if (rawActions.length === 0) {
      res.status(400).json({ error: 'No actions provided.' });
      return;
    }

    const context =
      req.body?.context && typeof req.body.context === 'object'
        ? {
            activeStudentId:
              typeof req.body.context.activeStudentId === 'string'
                ? req.body.context.activeStudentId
                : null,
            activeSubjectId:
              typeof req.body.context.activeSubjectId === 'string'
                ? req.body.context.activeSubjectId
                : null,
            activeChapterId:
              typeof req.body.context.activeChapterId === 'string'
                ? req.body.context.activeChapterId
                : null,
          }
        : undefined;

    const outcome = executeBatchAiActions(rawActions, context);
    const updatedWorkspace = getWorkspaceForRole('admin');
    res.json({
      actions: outcome.executedActions,
      errors: outcome.errors,
      workspace: updatedWorkspace,
    });
  });

  // --- VITE / STATIC FRONTEND SERVING ---

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Studyora server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
