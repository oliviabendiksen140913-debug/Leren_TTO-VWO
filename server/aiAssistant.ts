import type {
  AiExecutedAction,
  AvatarTone,
  QuestionItem,
  SubjectColorId,
  SubjectIconId,
} from '../src/types/studyora.ts';
import { createDbId, db, getWorkspaceForRole } from './db.ts';

interface ChatHistoryInput {
  role: 'user' | 'assistant';
  text: string;
}

interface AssistantContext {
  activeStudentId?: string | null;
  activeSubjectId?: string | null;
  activeChapterId?: string | null;
}

interface ProviderConfig {
  id: 'groq' | 'openrouter' | 'custom';
  label: string;
  endpoint: string;
  apiKey: string;
  model: string;
  extraHeaders?: Record<string, string>;
}

interface OpenAiToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

interface OpenAiChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: OpenAiToolCall[];
  tool_call_id?: string;
}

interface OpenAiChatResponse {
  choices?: Array<{
    message?: {
      role?: string;
      content?: string | null;
      tool_calls?: OpenAiToolCall[];
    };
  }>;
  error?: {
    message?: string;
    code?: string | number;
  };
}

const VALID_COLORS: SubjectColorId[] = [
  'soft-blue',
  'lavender',
  'periwinkle',
  'sky',
  'indigo',
  'slate-blue',
];

const VALID_ICONS: SubjectIconId[] = [
  'book',
  'calculator',
  'flask',
  'globe',
  'compass',
  'atom',
  'code',
  'pen',
  'layers',
  'music',
];

const OPENAI_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'inspect_chapter_details',
      description:
        'Read all existing learning objectives, study notes, vocabulary, exercises, and tests inside a specific chapter so you can build comprehensive tests or add non-duplicate content.',
      parameters: {
        type: 'object',
        properties: {
          chapterId: { type: 'string', description: 'The chapter ID to inspect.' },
        },
        required: ['chapterId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_student_profile',
      description: 'Create a new student profile in the database.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Full name or first name of the student.' },
          studyLevel: {
            type: 'string',
            description: 'Grade or track, e.g. TTO-VWO Year 2, Grade 10.',
          },
          goal: { type: 'string', description: 'Optional learning goal.' },
          avatarTone: {
            type: 'string',
            enum: ['soft-blue', 'lavender', 'indigo'],
            description: 'Avatar color theme.',
          },
        },
        required: ['name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_subject',
      description: 'Create a new school subject for a specific student.',
      parameters: {
        type: 'object',
        properties: {
          studentId: { type: 'string', description: 'ID of the student who owns this subject.' },
          name: { type: 'string', description: 'Subject name, e.g. Biology, German, History.' },
          code: { type: 'string', description: 'Optional short code or level, e.g. BIO-VWO.' },
          description: { type: 'string', description: 'Brief subject description.' },
          color: {
            type: 'string',
            enum: ['soft-blue', 'lavender', 'periwinkle', 'sky', 'indigo', 'slate-blue'],
          },
          icon: {
            type: 'string',
            enum: [
              'book',
              'calculator',
              'flask',
              'globe',
              'compass',
              'atom',
              'code',
              'pen',
              'layers',
              'music',
            ],
          },
        },
        required: ['studentId', 'name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_subject',
      description: 'Rename or update an existing subject.',
      parameters: {
        type: 'object',
        properties: {
          subjectId: { type: 'string', description: 'ID of the subject to update.' },
          name: { type: 'string', description: 'New subject name.' },
          code: { type: 'string', description: 'Updated code.' },
          description: { type: 'string', description: 'Updated description.' },
        },
        required: ['subjectId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_subject',
      description: 'Delete a subject and all chapters, notes, exercises, and tests inside it.',
      parameters: {
        type: 'object',
        properties: {
          subjectId: { type: 'string', description: 'ID of the subject to delete.' },
        },
        required: ['subjectId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_chapter',
      description:
        'Create a new chapter inside a subject, optionally including its learning objectives.',
      parameters: {
        type: 'object',
        properties: {
          subjectId: { type: 'string', description: 'ID of the parent subject.' },
          title: { type: 'string', description: 'Chapter title, e.g. Chapter 4: Cases & Prepositions.' },
          description: { type: 'string', description: 'Short chapter overview.' },
          learningObjectives: {
            type: 'array',
            items: { type: 'string' },
            description: 'Clear list of learning objectives for this chapter.',
          },
        },
        required: ['subjectId', 'title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_chapter',
      description:
        'Rename a chapter, update its description, or set/append its learning objectives.',
      parameters: {
        type: 'object',
        properties: {
          chapterId: { type: 'string', description: 'ID of the chapter to update.' },
          title: { type: 'string', description: 'New chapter title.' },
          description: { type: 'string', description: 'New chapter description.' },
          learningObjectives: {
            type: 'array',
            items: { type: 'string' },
            description: 'List of learning objectives to add or replace.',
          },
          objectivesMode: {
            type: 'string',
            enum: ['append', 'replace'],
            description: "Either 'append' (keep existing and add new) or 'replace'. Defaults to 'append'.",
          },
        },
        required: ['chapterId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_chapter',
      description: 'Delete a chapter and all materials inside it.',
      parameters: {
        type: 'object',
        properties: {
          chapterId: { type: 'string', description: 'ID of the chapter to delete.' },
        },
        required: ['chapterId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_study_note',
      description:
        'Add comprehensive theory, explanations, examples, and key takeaways as a study note in a chapter.',
      parameters: {
        type: 'object',
        properties: {
          chapterId: { type: 'string', description: 'Target chapter ID.' },
          title: { type: 'string', description: 'Title of the study note / theory section.' },
          content: {
            type: 'string',
            description: 'Detailed, clear explanation, grammar/theory rules, and worked examples.',
          },
          keyTakeaways: {
            type: 'array',
            items: { type: 'string' },
            description: 'Concise summary bullet points.',
          },
        },
        required: ['chapterId', 'title', 'content'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_vocabulary_items',
      description: 'Add a list of key vocabulary terms, translations, or definitions to a chapter.',
      parameters: {
        type: 'object',
        properties: {
          chapterId: { type: 'string', description: 'Target chapter ID.' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                term: { type: 'string' },
                definition: { type: 'string' },
                example: { type: 'string' },
              },
              required: ['term', 'definition'],
            },
            description: 'Vocabulary entries to add.',
          },
        },
        required: ['chapterId', 'items'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_exercise_set',
      description:
        'Create an interactive practice exercise set in a chapter with multiple-choice and/or open-answer questions, answers, hints, and feedback explanations.',
      parameters: {
        type: 'object',
        properties: {
          chapterId: { type: 'string', description: 'Target chapter ID.' },
          title: { type: 'string', description: 'Title of the practice exercise set.' },
          description: { type: 'string', description: 'Short instructions.' },
          passingScore: { type: 'number', description: 'Target passing percentage (default 60).' },
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                prompt: { type: 'string', description: 'Question text.' },
                type: {
                  type: 'string',
                  enum: ['multiple-choice', 'open-answer'],
                  description: "Either 'multiple-choice' or 'open-answer'.",
                },
                options: {
                  type: 'array',
                  items: { type: 'string' },
                  description: '2-5 answer choices (required if multiple-choice).',
                },
                correctAnswer: {
                  type: 'string',
                  description: 'Exact correct answer string (must match one option if multiple-choice).',
                },
                points: { type: 'number', description: 'Points for this question (default 1).' },
                hint: { type: 'string', description: 'Optional helpful hint.' },
                explanation: {
                  type: 'string',
                  description: 'Feedback explanation shown after submission.',
                },
              },
              required: ['prompt', 'type', 'correctAnswer'],
            },
          },
        },
        required: ['chapterId', 'title', 'questions'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_practice_test',
      description:
        'Create a graded practice test in a chapter with multiple-choice and/or open-answer questions, answers, and feedback explanations.',
      parameters: {
        type: 'object',
        properties: {
          chapterId: { type: 'string', description: 'Target chapter ID.' },
          title: { type: 'string', description: 'Title of the practice test.' },
          description: { type: 'string', description: 'Test overview and instructions.' },
          passingScore: { type: 'number', description: 'Passing percentage (default 70).' },
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                prompt: { type: 'string', description: 'Question text.' },
                type: {
                  type: 'string',
                  enum: ['multiple-choice', 'open-answer'],
                  description: "Either 'multiple-choice' or 'open-answer'.",
                },
                options: {
                  type: 'array',
                  items: { type: 'string' },
                  description: '2-5 answer choices (required if multiple-choice).',
                },
                correctAnswer: {
                  type: 'string',
                  description: 'Exact correct answer string (must match one option if multiple-choice).',
                },
                points: { type: 'number', description: 'Points for this question (default 1).' },
                explanation: {
                  type: 'string',
                  description: 'Feedback explanation shown in test corrections.',
                },
              },
              required: ['prompt', 'type', 'correctAnswer'],
            },
          },
        },
        required: ['chapterId', 'title', 'questions'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_activity',
      description: 'Delete a practice exercise set or test by its ID.',
      parameters: {
        type: 'object',
        properties: {
          activityId: { type: 'string', description: 'ID of the exercise or test to delete.' },
        },
        required: ['activityId'],
      },
    },
  },
];

function isRealSecret(value: string | undefined, placeholders: string[]): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed || placeholders.includes(trimmed)) return '';
  return trimmed;
}

export function resolveFreeAiProvider(): ProviderConfig | null {
  const groqKey = isRealSecret(process.env.GROQ_API_KEY, ['MY_GROQ_API_KEY']);
  if (groqKey) {
    return {
      id: 'groq',
      label: 'Groq Free Tier (Llama 3.3 70B)',
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: groqKey,
      model: process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile',
    };
  }

  const openRouterKey = isRealSecret(process.env.OPENROUTER_API_KEY, [
    'MY_OPENROUTER_API_KEY',
  ]);
  if (openRouterKey) {
    const appUrl = process.env.APP_URL?.trim() || 'http://localhost:3000';
    return {
      id: 'openrouter',
      label: 'OpenRouter Free Pool',
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: openRouterKey,
      model: process.env.OPENROUTER_MODEL?.trim() || 'openrouter/free',
      extraHeaders: {
        'HTTP-Referer': appUrl,
        'X-Title': 'Studyora',
      },
    };
  }

  const customBase = process.env.FREE_AI_BASE_URL?.trim().replace(/\/+$/, '');
  if (customBase) {
    const customKey = process.env.FREE_AI_API_KEY?.trim() || 'local-free';
    return {
      id: 'custom',
      label: 'Custom OpenAI-Compatible Endpoint',
      endpoint: `${customBase}/chat/completions`,
      apiKey: customKey,
      model: process.env.FREE_AI_MODEL?.trim() || 'llama3.1',
    };
  }

  return null;
}

export function getAiProviderStatus(): {
  aiConfigured: boolean;
  aiProvider: string;
} {
  const provider = resolveFreeAiProvider();
  return {
    aiConfigured: Boolean(provider),
    aiProvider: provider ? provider.label : 'Not configured',
  };
}

function sanitizeQuestions(rawQuestions: unknown): QuestionItem[] {
  if (!Array.isArray(rawQuestions)) return [];
  const result: QuestionItem[] = [];

  for (const item of rawQuestions) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const prompt = typeof obj.prompt === 'string' ? obj.prompt.trim() : '';
    const correctAnswer =
      typeof obj.correctAnswer === 'string' ? obj.correctAnswer.trim() : '';
    if (!prompt || !correctAnswer) continue;

    const rawType = obj.type === 'open-answer' ? 'open-answer' : 'multiple-choice';
    const rawOptions = Array.isArray(obj.options)
      ? obj.options
          .filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
          .map((o) => o.trim())
      : [];

    let finalType: 'multiple-choice' | 'open-answer' = rawType;
    let finalOptions = rawOptions;
    const finalCorrect = correctAnswer;

    if (finalType === 'multiple-choice') {
      if (!finalOptions.includes(finalCorrect)) {
        finalOptions = [finalCorrect, ...finalOptions];
      }
      if (finalOptions.length < 2) {
        finalType = 'open-answer';
        finalOptions = [];
      }
    } else {
      finalOptions = [];
    }

    result.push({
      id: createDbId('q'),
      prompt,
      type: finalType,
      options: finalOptions,
      correctAnswer: finalCorrect,
      points:
        typeof obj.points === 'number' && obj.points >= 1
          ? Math.min(25, Math.round(obj.points))
          : 1,
      hint: typeof obj.hint === 'string' ? obj.hint.trim() : '',
      explanation:
        typeof obj.explanation === 'string' ? obj.explanation.trim() : '',
    });
  }

  return result;
}

function executeToolCall(
  name: string,
  args: Record<string, unknown>,
  executedActions: AiExecutedAction[],
): Record<string, unknown> {
  const now = new Date().toISOString();

  if (name === 'inspect_chapter_details') {
    const chapterId = String(args.chapterId ?? '');
    const chapter = db
      .prepare('SELECT * FROM chapters WHERE id = ?')
      .get(chapterId) as Record<string, unknown> | undefined;
    if (!chapter) return { error: `Chapter ${chapterId} not found.` };

    const notes = db
      .prepare('SELECT id, title, content FROM notes WHERE chapter_id = ?')
      .all(chapterId);
    const vocabulary = db
      .prepare('SELECT id, term, definition FROM vocabulary WHERE chapter_id = ?')
      .all(chapterId);
    const activities = db
      .prepare(
        'SELECT id, kind, title, passing_score FROM activities WHERE chapter_id = ?',
      )
      .all(chapterId);

    return {
      chapter: {
        id: chapter.id,
        title: chapter.title,
        description: chapter.description,
        learningObjectives: JSON.parse(
          String(chapter.learning_objectives_json || '[]'),
        ),
      },
      notes,
      vocabulary,
      activities,
    };
  }

  if (name === 'create_student_profile') {
    const studentName = String(args.name ?? '').trim();
    if (!studentName) return { error: 'Student name is required.' };
    const id = createDbId('stu');
    const studyLevel = String(args.studyLevel ?? 'TTO-VWO Student').trim();
    const goal = String(args.goal ?? '').trim();
    const toneRaw = String(args.avatarTone ?? 'soft-blue');
    const avatarTone: AvatarTone =
      toneRaw === 'lavender' || toneRaw === 'indigo' ? toneRaw : 'soft-blue';

    db.prepare(
      `INSERT INTO students (id, name, study_level, goal, avatar_tone, passcode_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?)`,
    ).run(id, studentName, studyLevel, goal, avatarTone, now, now);

    executedActions.push({
      tool: name,
      summary: `Created student profile "${studentName}"`,
      studentId: id,
    });
    return { success: true, studentId: id, name: studentName };
  }

  if (name === 'create_subject') {
    const studentId = String(args.studentId ?? '').trim();
    const subjName = String(args.name ?? '').trim();
    if (!studentId || !subjName) {
      return { error: 'Both studentId and subject name are required.' };
    }
    const student = db
      .prepare('SELECT id, name FROM students WHERE id = ?')
      .get(studentId) as { id: string; name: string } | undefined;
    if (!student) return { error: `Student ${studentId} does not exist.` };

    const existing = db
      .prepare(
        'SELECT id, name FROM subjects WHERE student_id = ? AND LOWER(name) = LOWER(?)',
      )
      .get(studentId, subjName) as { id: string; name: string } | undefined;
    if (existing) {
      return {
        alreadyExists: true,
        subjectId: existing.id,
        name: existing.name,
      };
    }

    const id = createDbId('subj');
    const code = String(args.code ?? '').trim().slice(0, 20);
    const description = String(args.description ?? '').trim();
    const color = VALID_COLORS.includes(args.color as SubjectColorId)
      ? (args.color as SubjectColorId)
      : 'soft-blue';
    const icon = VALID_ICONS.includes(args.icon as SubjectIconId)
      ? (args.icon as SubjectIconId)
      : 'book';

    db.prepare(
      `INSERT INTO subjects (id, student_id, name, code, description, color, icon, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, studentId, subjName, code, description, color, icon, now, now);

    executedActions.push({
      tool: name,
      summary: `Created subject "${subjName}" for ${student.name}`,
      studentId,
      subjectId: id,
    });
    return { success: true, subjectId: id, name: subjName, studentId };
  }

  if (name === 'update_subject') {
    const subjectId = String(args.subjectId ?? '').trim();
    const existing = db
      .prepare('SELECT * FROM subjects WHERE id = ?')
      .get(subjectId) as Record<string, unknown> | undefined;
    if (!existing) return { error: `Subject ${subjectId} not found.` };

    const nextName =
      typeof args.name === 'string' && args.name.trim()
        ? args.name.trim()
        : String(existing.name);
    const nextCode =
      typeof args.code === 'string'
        ? args.code.trim().slice(0, 20)
        : String(existing.code);
    const nextDesc =
      typeof args.description === 'string'
        ? args.description.trim()
        : String(existing.description);

    db.prepare(
      'UPDATE subjects SET name = ?, code = ?, description = ?, updated_at = ? WHERE id = ?',
    ).run(nextName, nextCode, nextDesc, now, subjectId);

    executedActions.push({
      tool: name,
      summary: `Updated subject "${nextName}"`,
      studentId: String(existing.student_id),
      subjectId,
    });
    return { success: true, subjectId, name: nextName };
  }

  if (name === 'delete_subject') {
    const subjectId = String(args.subjectId ?? '').trim();
    const existing = db
      .prepare('SELECT id, name, student_id FROM subjects WHERE id = ?')
      .get(subjectId) as { id: string; name: string; student_id: string } | undefined;
    if (!existing) return { error: `Subject ${subjectId} not found.` };

    db.prepare('DELETE FROM subjects WHERE id = ?').run(subjectId);
    executedActions.push({
      tool: name,
      summary: `Deleted subject "${existing.name}"`,
      studentId: existing.student_id,
    });
    return { success: true, deletedSubjectName: existing.name };
  }

  if (name === 'create_chapter') {
    const subjectId = String(args.subjectId ?? '').trim();
    const title = String(args.title ?? '').trim();
    if (!subjectId || !title) {
      return { error: 'subjectId and title are required.' };
    }
    const subject = db
      .prepare('SELECT id, student_id, name FROM subjects WHERE id = ?')
      .get(subjectId) as { id: string; student_id: string; name: string } | undefined;
    if (!subject) return { error: `Subject ${subjectId} not found.` };

    const existing = db
      .prepare(
        'SELECT id, title FROM chapters WHERE subject_id = ? AND LOWER(title) = LOWER(?)',
      )
      .get(subjectId, title) as { id: string; title: string } | undefined;
    if (existing) {
      return { alreadyExists: true, chapterId: existing.id, title: existing.title };
    }

    const maxRow = db
      .prepare('SELECT MAX(sort_order) as maxOrder FROM chapters WHERE subject_id = ?')
      .get(subjectId) as { maxOrder: number | null };
    const nextOrder = (maxRow?.maxOrder ?? 0) + 1;

    const description = String(args.description ?? '').trim();
    const learningObjectives = Array.isArray(args.learningObjectives)
      ? args.learningObjectives
          .filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
          .map((o) => o.trim())
      : [];

    const id = createDbId('chap');
    db.prepare(
      `INSERT INTO chapters (id, subject_id, student_id, sort_order, title, description, learning_objectives_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      subjectId,
      subject.student_id,
      nextOrder,
      title,
      description,
      JSON.stringify(learningObjectives),
      now,
      now,
    );

    executedActions.push({
      tool: name,
      summary: `Created chapter "${title}" in ${subject.name}`,
      studentId: subject.student_id,
      subjectId,
      chapterId: id,
    });
    return {
      success: true,
      chapterId: id,
      title,
      subjectId,
      learningObjectivesCount: learningObjectives.length,
    };
  }

  if (name === 'update_chapter') {
    const chapterId = String(args.chapterId ?? '').trim();
    const existing = db
      .prepare('SELECT * FROM chapters WHERE id = ?')
      .get(chapterId) as Record<string, unknown> | undefined;
    if (!existing) return { error: `Chapter ${chapterId} not found.` };

    const nextTitle =
      typeof args.title === 'string' && args.title.trim()
        ? args.title.trim()
        : String(existing.title);
    const nextDesc =
      typeof args.description === 'string'
        ? args.description.trim()
        : String(existing.description);

    const oldObjectives: string[] = JSON.parse(
      String(existing.learning_objectives_json || '[]'),
    );
    let nextObjectives = oldObjectives;
    if (Array.isArray(args.learningObjectives)) {
      const incoming = args.learningObjectives
        .filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
        .map((o) => o.trim());
      if (args.objectivesMode === 'replace') {
        nextObjectives = incoming;
      } else {
        const merged = [...oldObjectives];
        for (const obj of incoming) {
          if (!merged.some((m) => m.toLowerCase() === obj.toLowerCase())) {
            merged.push(obj);
          }
        }
        nextObjectives = merged;
      }
    }

    db.prepare(
      `UPDATE chapters SET title = ?, description = ?, learning_objectives_json = ?, updated_at = ? WHERE id = ?`,
    ).run(nextTitle, nextDesc, JSON.stringify(nextObjectives), now, chapterId);

    executedActions.push({
      tool: name,
      summary: `Updated chapter "${nextTitle}"`,
      studentId: String(existing.student_id),
      subjectId: String(existing.subject_id),
      chapterId,
    });
    return {
      success: true,
      chapterId,
      title: nextTitle,
      learningObjectives: nextObjectives,
    };
  }

  if (name === 'delete_chapter') {
    const chapterId = String(args.chapterId ?? '').trim();
    const existing = db
      .prepare('SELECT id, title, student_id, subject_id FROM chapters WHERE id = ?')
      .get(chapterId) as
      | { id: string; title: string; student_id: string; subject_id: string }
      | undefined;
    if (!existing) return { error: `Chapter ${chapterId} not found.` };

    db.prepare('DELETE FROM chapters WHERE id = ?').run(chapterId);
    executedActions.push({
      tool: name,
      summary: `Deleted chapter "${existing.title}"`,
      studentId: existing.student_id,
      subjectId: existing.subject_id,
    });
    return { success: true, deletedChapterTitle: existing.title };
  }

  if (name === 'add_study_note') {
    const chapterId = String(args.chapterId ?? '').trim();
    const title = String(args.title ?? '').trim();
    const content = String(args.content ?? '').trim();
    if (!chapterId || !title || !content) {
      return { error: 'chapterId, title, and content are required.' };
    }
    const chapter = db
      .prepare('SELECT id, subject_id, student_id, title FROM chapters WHERE id = ?')
      .get(chapterId) as
      | { id: string; subject_id: string; student_id: string; title: string }
      | undefined;
    if (!chapter) return { error: `Chapter ${chapterId} not found.` };

    const keyTakeaways = Array.isArray(args.keyTakeaways)
      ? args.keyTakeaways
          .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
          .map((t) => t.trim())
      : [];

    const id = createDbId('note');
    db.prepare(
      `INSERT INTO notes (id, chapter_id, subject_id, student_id, title, content, key_takeaways_json, reviewed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    ).run(
      id,
      chapterId,
      chapter.subject_id,
      chapter.student_id,
      title,
      content,
      JSON.stringify(keyTakeaways),
      now,
      now,
    );

    executedActions.push({
      tool: name,
      summary: `Added study note "${title}" to ${chapter.title}`,
      studentId: chapter.student_id,
      subjectId: chapter.subject_id,
      chapterId,
    });
    return { success: true, noteId: id, title };
  }

  if (name === 'add_vocabulary_items') {
    const chapterId = String(args.chapterId ?? '').trim();
    const chapter = db
      .prepare('SELECT id, subject_id, student_id, title FROM chapters WHERE id = ?')
      .get(chapterId) as
      | { id: string; subject_id: string; student_id: string; title: string }
      | undefined;
    if (!chapter) return { error: `Chapter ${chapterId} not found.` };

    const rawItems = Array.isArray(args.items) ? args.items : [];
    let count = 0;
    const stmt = db.prepare(
      `INSERT INTO vocabulary (id, chapter_id, subject_id, student_id, term, definition, example, mastered, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    );

    for (const entry of rawItems) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Record<string, unknown>;
      const term = typeof obj.term === 'string' ? obj.term.trim() : '';
      const definition =
        typeof obj.definition === 'string' ? obj.definition.trim() : '';
      const example = typeof obj.example === 'string' ? obj.example.trim() : '';
      if (!term || !definition) continue;

      stmt.run(
        createDbId('voc'),
        chapterId,
        chapter.subject_id,
        chapter.student_id,
        term,
        definition,
        example,
        now,
        now,
      );
      count++;
    }

    if (count === 0) return { error: 'No valid vocabulary items provided.' };

    executedActions.push({
      tool: name,
      summary: `Added ${count} vocabulary ${count === 1 ? 'term' : 'terms'} to ${chapter.title}`,
      studentId: chapter.student_id,
      subjectId: chapter.subject_id,
      chapterId,
    });
    return { success: true, addedCount: count };
  }

  if (name === 'create_exercise_set' || name === 'create_practice_test') {
    const kind = name === 'create_practice_test' ? 'test' : 'exercise';
    const chapterId = String(args.chapterId ?? '').trim();
    const title = String(args.title ?? '').trim();
    const questions = sanitizeQuestions(args.questions);
    if (!chapterId || !title || questions.length === 0) {
      return {
        error: 'chapterId, title, and at least 1 valid question are required.',
      };
    }

    const chapter = db
      .prepare('SELECT id, subject_id, student_id, title FROM chapters WHERE id = ?')
      .get(chapterId) as
      | { id: string; subject_id: string; student_id: string; title: string }
      | undefined;
    if (!chapter) return { error: `Chapter ${chapterId} not found.` };

    const maxRow = db
      .prepare(
        'SELECT MAX(sort_order) as maxOrder FROM activities WHERE chapter_id = ? AND kind = ?',
      )
      .get(chapterId, kind) as { maxOrder: number | null };
    const nextOrder = (maxRow?.maxOrder ?? 0) + 1;

    const description = String(args.description ?? '').trim();
    const defaultPass = kind === 'test' ? 70 : 60;
    const passingScore =
      typeof args.passingScore === 'number'
        ? Math.max(1, Math.min(100, Math.round(args.passingScore)))
        : defaultPass;

    const id = createDbId('act');
    db.prepare(
      `INSERT INTO activities (id, chapter_id, subject_id, student_id, kind, sort_order, title, description, passing_score, questions_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      chapterId,
      chapter.subject_id,
      chapter.student_id,
      kind,
      nextOrder,
      title,
      description,
      passingScore,
      JSON.stringify(questions),
      now,
      now,
    );

    executedActions.push({
      tool: name,
      summary: `Created ${kind === 'test' ? 'practice test' : 'exercise set'} "${title}" (${questions.length} questions)`,
      studentId: chapter.student_id,
      subjectId: chapter.subject_id,
      chapterId,
    });
    return {
      success: true,
      activityId: id,
      kind,
      title,
      questionCount: questions.length,
    };
  }

  if (name === 'delete_activity') {
    const activityId = String(args.activityId ?? '').trim();
    const existing = db
      .prepare(
        'SELECT id, title, student_id, subject_id, chapter_id FROM activities WHERE id = ?',
      )
      .get(activityId) as
      | {
          id: string;
          title: string;
          student_id: string;
          subject_id: string;
          chapter_id: string;
        }
      | undefined;
    if (!existing) return { error: `Activity ${activityId} not found.` };

    db.prepare('DELETE FROM activities WHERE id = ?').run(activityId);
    executedActions.push({
      tool: name,
      summary: `Deleted "${existing.title}"`,
      studentId: existing.student_id,
      subjectId: existing.subject_id,
      chapterId: existing.chapter_id,
    });
    return { success: true, deletedTitle: existing.title };
  }

  return { error: `Unknown tool: ${name}` };
}

function buildSystemInstruction(context: AssistantContext): string {
  const workspace = getWorkspaceForRole('admin');
  const snapshot = {
    students: workspace.students.map((s) => ({
      id: s.id,
      name: s.name,
      studyLevel: s.studyLevel,
    })),
    subjects: workspace.subjects.map((s) => ({
      id: s.id,
      studentId: s.studentId,
      name: s.name,
      code: s.code,
    })),
    chapters: workspace.chapters.map((c) => ({
      id: c.id,
      subjectId: c.subjectId,
      studentId: c.studentId,
      order: c.order,
      title: c.title,
      learningObjectives: c.learningObjectives,
    })),
    activities: workspace.activities.map((a) => ({
      id: a.id,
      chapterId: a.chapterId,
      kind: a.kind,
      title: a.title,
      questionCount: a.questions.length,
    })),
  };

  return `You are the built-in AI curriculum and platform manager for Studyora (Leren_tto-vwo), assisting administrator Olivia.
Your job is to ACTUALLY execute database actions using your function tools whenever Olivia asks to create, edit, organize, or delete students, subjects, chapters, learning objectives, theory/explanations, vocabulary, practice exercises, or tests.

CURRENT UI CONTEXT:
- Active Student ID: ${context.activeStudentId ?? 'None selected'}
- Active Subject ID: ${context.activeSubjectId ?? 'None selected'}
- Active Chapter ID: ${context.activeChapterId ?? 'None selected'}

CURRENT DATABASE STATE:
${JSON.stringify(snapshot, null, 2)}

RULES FOR EXECUTION:
1. Never just explain how to do something in the UI—perform the real database changes using the provided tools!
2. Support ANY school subject (German, Dutch, English, French, Spanish, Biology, History, Geography, Mathematics, Physics, Chemistry, Economics, Computer Science, etc.) at TTO-VWO or high-school academic depth.
3. Identifying the student:
   - If Active Student ID is set, use that student unless Olivia explicitly names a different student.
   - If Active Student ID is not set and there is exactly 1 student in the database, use that student automatically.
   - If there are 0 students in the database and Olivia asks to add a subject/chapter, ask Olivia for the student's name (or whether to create a student profile first), UNLESS she already included the student's name in her request.
   - If there are 2+ students and Active Student ID is not set and she didn't name one, ask Olivia which student she wants to update.
4. Identifying the subject & chapter:
   - When Olivia asks to add a chapter to a subject (e.g. "Add a chapter to German called Chapter 4..."), look up that subject for the target student. If the subject does not exist yet for that student, create it first with \`create_subject\`, then create the chapter with \`create_chapter\`.
   - When Olivia asks to create a full chapter on a topic (e.g. "I need to learn the cases, prepositions and personal pronouns"), automatically do ALL of these steps in order:
     a) Ensure the subject and chapter exist, and include clear \`learningObjectives\` on the chapter.
     b) Add rich, well-structured theory & explanations (\`add_study_note\`) covering every requested topic with clear rules and concrete examples.
     c) If helpful for the subject (especially languages or terminology-rich topics), add key terms with \`add_vocabulary_items\`.
     d) Create interactive practice exercises (\`create_exercise_set\`) with a mix of \`multiple-choice\` and \`open-answer\` questions, each with accurate \`correctAnswer\`, helpful \`hint\`, and clear \`explanation\` feedback!
     e) Create a graded practice test (\`create_practice_test\`) covering the chapter's topics with \`explanation\` feedback on each question.
5. Contextual commands:
   - Phrases like "this chapter", "Make 15 practice questions about this chapter", "Create a test covering everything in this chapter", or "Delete this chapter" refer to Active Chapter ID. If Active Chapter ID is not set and no chapter was named, ask which chapter she means!
   - When creating a test covering everything in a chapter, call \`inspect_chapter_details\` first so the test covers all existing notes, vocabulary, and learning objectives.
   - When asked for N questions (e.g. 15 practice questions), generate the full requested number of distinct, high-quality questions!
6. Ask for missing information only when genuinely ambiguous or missing. Otherwise, execute directly and summarize concisely what was saved to the database.`;
}

async function callOpenAiCompatibleCompletion(
  provider: ProviderConfig,
  messages: OpenAiChatMessage[],
): Promise<NonNullable<NonNullable<OpenAiChatResponse['choices']>[number]['message']>> {
  const response = await fetch(provider.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${provider.apiKey}`,
      ...provider.extraHeaders,
    },
    body: JSON.stringify({
      model: provider.model,
      messages,
      tools: OPENAI_TOOLS,
      tool_choice: 'auto',
      temperature: 0.4,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as OpenAiChatResponse;

  if (!response.ok) {
    const upstreamMsg = data.error?.message || `HTTP ${response.status}`;
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        `${provider.label} rejected the API key (${upstreamMsg}). Please verify your free key in Settings > Secrets.`,
      );
    }
    if (response.status === 429) {
      throw new Error(
        `${provider.label} free-tier rate limit reached (${upstreamMsg}). Please wait a moment and try again.`,
      );
    }
    throw new Error(`${provider.label} error: ${upstreamMsg}`);
  }

  const msg = data.choices?.[0]?.message;
  if (!msg) {
    throw new Error(`${provider.label} returned an empty response.`);
  }
  return msg;
}

export async function runAiAssistantChat(params: {
  message: string;
  history: ChatHistoryInput[];
  context: AssistantContext;
}) {
  const provider = resolveFreeAiProvider();
  if (!provider) {
    throw new Error(
      'No free AI API key is configured yet. Create a free API key with no credit card at console.groq.com (GROQ_API_KEY) or openrouter.ai (OPENROUTER_API_KEY), then add it to Settings > Secrets.',
    );
  }

  const recentHistory = params.history.slice(-12);
  const messages: OpenAiChatMessage[] = [
    {
      role: 'system',
      content: buildSystemInstruction(params.context),
    },
    ...recentHistory.map((item) => ({
      role: item.role === 'assistant' ? ('assistant' as const) : ('user' as const),
      content: item.text,
    })),
    {
      role: 'user',
      content: params.message,
    },
  ];

  const executedActions: AiExecutedAction[] = [];
  let finalText = '';

  for (let round = 0; round < 10; round++) {
    // Refresh system instruction each round so subsequent tool calls see newly created IDs
    messages[0] = {
      role: 'system',
      content: buildSystemInstruction(params.context),
    };

    const assistantMsg = await callOpenAiCompatibleCompletion(provider, messages);
    const toolCalls = assistantMsg.tool_calls;

    if (toolCalls && toolCalls.length > 0) {
      messages.push({
        role: 'assistant',
        content: assistantMsg.content ?? null,
        tool_calls: toolCalls,
      });

      for (const tc of toolCalls) {
        let parsedArgs: Record<string, unknown> = {};
        let toolResult: Record<string, unknown>;
        try {
          parsedArgs = tc.function.arguments
            ? (JSON.parse(tc.function.arguments) as Record<string, unknown>)
            : {};
          toolResult = executeToolCall(tc.function.name, parsedArgs, executedActions);
        } catch (err) {
          toolResult = {
            error: `Invalid arguments for ${tc.function.name}: ${
              err instanceof Error ? err.message : 'parse error'
            }`,
          };
        }

        messages.push({
          role: 'tool',
          tool_call_id: tc.id,
          content: JSON.stringify(toolResult),
        });
      }
      continue;
    }

    finalText = assistantMsg.content?.trim() ?? '';
    break;
  }

  if (!finalText) {
    finalText =
      executedActions.length > 0
        ? 'Completed the requested updates in Studyora.'
        : 'I could not generate a response. Please try rephrasing your request.';
  }

  return {
    reply: finalText,
    actions: executedActions,
    provider: provider.label,
  };
}

export interface RawBatchAction {
  tool: string;
  args?: Record<string, unknown>;
}

const ALLOWED_BATCH_TOOLS = new Set([
  'create_student_profile',
  'create_subject',
  'update_subject',
  'delete_subject',
  'create_chapter',
  'update_chapter',
  'delete_chapter',
  'add_study_note',
  'add_vocabulary_items',
  'create_exercise_set',
  'create_practice_test',
  'delete_activity',
]);

export function executeBatchAiActions(
  rawActions: RawBatchAction[],
  context?: AssistantContext,
): {
  executedActions: AiExecutedAction[];
  errors: string[];
} {
  const executedActions: AiExecutedAction[] = [];
  const errors: string[] = [];

  let lastStudentId: string | null = context?.activeStudentId ?? null;
  let lastSubjectId: string | null = context?.activeSubjectId ?? null;
  let lastChapterId: string | null = context?.activeChapterId ?? null;

  const resolveStudentId = (raw: unknown): string => {
    const val = typeof raw === 'string' ? raw.trim() : '';
    if (!val || val.startsWith('$') || val.toUpperCase().includes('LAST_STUDENT')) {
      if (lastStudentId) return lastStudentId;
      const single = db.prepare('SELECT id FROM students LIMIT 2').all() as Array<{
        id: string;
      }>;
      if (single.length === 1) return single[0].id;
      return '';
    }
    const exact = db.prepare('SELECT id FROM students WHERE id = ?').get(val) as
      | { id: string }
      | undefined;
    if (exact) return exact.id;
    const byName = db
      .prepare('SELECT id FROM students WHERE LOWER(name) = LOWER(?)')
      .get(val) as { id: string } | undefined;
    if (byName) return byName.id;
    return lastStudentId ?? val;
  };

  const resolveSubjectId = (raw: unknown): string => {
    const val = typeof raw === 'string' ? raw.trim() : '';
    if (!val || val.startsWith('$') || val.toUpperCase().includes('LAST_SUBJECT')) {
      return lastSubjectId ?? '';
    }
    const exact = db.prepare('SELECT id FROM subjects WHERE id = ?').get(val) as
      | { id: string }
      | undefined;
    if (exact) return exact.id;
    if (lastStudentId) {
      const scoped = db
        .prepare('SELECT id FROM subjects WHERE student_id = ? AND LOWER(name) = LOWER(?)')
        .get(lastStudentId, val) as { id: string } | undefined;
      if (scoped) return scoped.id;
    }
    const byName = db
      .prepare('SELECT id FROM subjects WHERE LOWER(name) = LOWER(?)')
      .get(val) as { id: string } | undefined;
    if (byName) return byName.id;
    return lastSubjectId ?? val;
  };

  const resolveChapterId = (raw: unknown): string => {
    const val = typeof raw === 'string' ? raw.trim() : '';
    if (!val || val.startsWith('$') || val.toUpperCase().includes('LAST_CHAPTER')) {
      return lastChapterId ?? '';
    }
    const exact = db.prepare('SELECT id FROM chapters WHERE id = ?').get(val) as
      | { id: string }
      | undefined;
    if (exact) return exact.id;
    if (lastSubjectId) {
      const scoped = db
        .prepare('SELECT id FROM chapters WHERE subject_id = ? AND LOWER(title) = LOWER(?)')
        .get(lastSubjectId, val) as { id: string } | undefined;
      if (scoped) return scoped.id;
    }
    const byTitle = db
      .prepare('SELECT id FROM chapters WHERE LOWER(title) = LOWER(?)')
      .get(val) as { id: string } | undefined;
    if (byTitle) return byTitle.id;
    return lastChapterId ?? val;
  };

  for (const item of rawActions.slice(0, 25)) {
    if (!item || typeof item.tool !== 'string') continue;
    const tool = item.tool.trim();
    if (!ALLOWED_BATCH_TOOLS.has(tool)) {
      errors.push(`Unsupported tool action: ${tool}`);
      continue;
    }

    const args: Record<string, unknown> = { ...(item.args ?? {}) };
    if (tool === 'create_subject') {
      args.studentId = resolveStudentId(args.studentId);
    } else if (tool === 'update_subject' || tool === 'delete_subject') {
      args.subjectId = resolveSubjectId(args.subjectId);
    } else if (tool === 'create_chapter') {
      args.subjectId = resolveSubjectId(args.subjectId);
    } else if (
      tool === 'update_chapter' ||
      tool === 'delete_chapter' ||
      tool === 'add_study_note' ||
      tool === 'add_vocabulary_items' ||
      tool === 'create_exercise_set' ||
      tool === 'create_practice_test'
    ) {
      args.chapterId = resolveChapterId(args.chapterId);
    }

    const res = executeToolCall(tool, args, executedActions);
    if (typeof res.error === 'string') {
      errors.push(res.error);
      continue;
    }
    if (typeof res.studentId === 'string') lastStudentId = res.studentId;
    if (typeof res.subjectId === 'string') lastSubjectId = res.subjectId;
    if (typeof res.chapterId === 'string') lastChapterId = res.chapterId;
  }

  return { executedActions, errors };
}

