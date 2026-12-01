import type { MLCEngineInterface } from '@mlc-ai/web-llm';
import type { StudyoraDatabase } from '../types/studyora';

export interface BrowserAiAction {
  tool: string;
  args: Record<string, unknown>;
}

interface ParsedBrowserAiOutput {
  reply: string;
  actions: BrowserAiAction[];
}

let cachedEngine: MLCEngineInterface | null = null;
let loadedModelId: string | null = null;

export async function detectWebGpuSupport(): Promise<{
  supported: boolean;
  hasF16: boolean;
  reason?: string;
}> {
  if (typeof navigator === 'undefined') {
    return { supported: false, hasF16: false, reason: 'Browser environment unavailable.' };
  }
  const gpu = (navigator as Navigator & {
    gpu?: { requestAdapter: () => Promise<{ features?: { has: (name: string) => boolean } } | null> };
  }).gpu;

  if (!gpu) {
    return {
      supported: false,
      hasF16: false,
      reason: 'WebGPU is not enabled in this browser. Use a recent desktop Chrome or Edge browser, or connect a free Groq/OpenRouter key (no address required).',
    };
  }

  try {
    const adapter = await gpu.requestAdapter();
    if (!adapter) {
      return {
        supported: false,
        hasF16: false,
        reason: 'No compatible WebGPU graphics adapter was detected on this device.',
      };
    }
    const hasF16 = Boolean(adapter.features?.has('shader-f16'));
    return { supported: true, hasF16 };
  } catch {
    return {
      supported: false,
      hasF16: false,
      reason: 'Unable to access WebGPU on this device.',
    };
  }
}

export function isBrowserAiReady(): boolean {
  return Boolean(cachedEngine);
}

export function getLoadedBrowserModelId(): string | null {
  return loadedModelId;
}

export async function initBrowserAiEngine(
  onProgress: (text: string, percent: number) => void,
): Promise<string> {
  if (cachedEngine && loadedModelId) {
    return loadedModelId;
  }

  const check = await detectWebGpuSupport();
  if (!check.supported) {
    throw new Error(check.reason ?? 'WebGPU is not supported in this browser.');
  }

  const modelId = check.hasF16
    ? 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC'
    : 'Qwen2.5-1.5B-Instruct-q4f32_1-MLC';

  const webllm = await import('@mlc-ai/web-llm');
  const engine = await webllm.CreateMLCEngine(modelId, {
    initProgressCallback: (report) => {
      const pct = Math.max(0, Math.min(100, Math.round((report.progress ?? 0) * 100)));
      onProgress(report.text || 'Loading local browser AI model...', pct);
    },
  });

  cachedEngine = engine;
  loadedModelId = modelId;
  return modelId;
}

function buildBrowserSystemPrompt(
  database: StudyoraDatabase,
  context: {
    activeStudentId?: string | null;
    activeSubjectId?: string | null;
    activeChapterId?: string | null;
  },
): string {
  const snapshot = {
    students: database.students.map((s) => ({
      id: s.id,
      name: s.name,
      studyLevel: s.studyLevel,
    })),
    subjects: database.subjects.map((s) => ({
      id: s.id,
      studentId: s.studentId,
      name: s.name,
    })),
    chapters: database.chapters.map((c) => ({
      id: c.id,
      subjectId: c.subjectId,
      title: c.title,
      learningObjectives: c.learningObjectives,
    })),
    activities: database.activities.map((a) => ({
      id: a.id,
      chapterId: a.chapterId,
      kind: a.kind,
      title: a.title,
    })),
  };

  return `You are Studyora's curriculum AI assistant for administrator Olivia.
Always reply ONLY with valid JSON matching this exact structure:
{
  "reply": "Short helpful explanation or clarifying question",
  "actions": [
    { "tool": "tool_name", "args": { ... } }
  ]
}

Available tools and args:
1. "create_student_profile": { "name": string, "studyLevel": string, "goal": string }
2. "create_subject": { "studentId": string (use existing ID or "$LAST_STUDENT"), "name": string, "code": string, "description": string }
3. "update_subject": { "subjectId": string, "name": string, "description": string }
4. "delete_subject": { "subjectId": string }
5. "create_chapter": { "subjectId": string (use existing ID or "$LAST_SUBJECT"), "title": string, "description": string, "learningObjectives": string[] }
6. "update_chapter": { "chapterId": string (existing ID or "$LAST_CHAPTER"), "title": string, "description": string, "learningObjectives": string[], "objectivesMode": "append" | "replace" }
7. "delete_chapter": { "chapterId": string }
8. "add_study_note": { "chapterId": string (existing ID or "$LAST_CHAPTER"), "title": string, "content": string, "keyTakeaways": string[] }
9. "add_vocabulary_items": { "chapterId": string (existing ID or "$LAST_CHAPTER"), "items": [{ "term": string, "definition": string, "example": string }] }
10. "create_exercise_set": { "chapterId": string (existing ID or "$LAST_CHAPTER"), "title": string, "description": string, "passingScore": 60, "questions": [{ "prompt": string, "type": "multiple-choice" | "open-answer", "options": string[], "correctAnswer": string, "points": 1, "hint": string, "explanation": string }] }
11. "create_practice_test": { "chapterId": string (existing ID or "$LAST_CHAPTER"), "title": string, "description": string, "passingScore": 70, "questions": [{ "prompt": string, "type": "multiple-choice" | "open-answer", "options": string[], "correctAnswer": string, "points": 1, "explanation": string }] }
12. "delete_activity": { "activityId": string }

Context:
- Active Student ID: ${context.activeStudentId ?? 'None'}
- Active Subject ID: ${context.activeSubjectId ?? 'None'}
- Active Chapter ID: ${context.activeChapterId ?? 'None'}

Current Database:
${JSON.stringify(snapshot)}

Rules:
- If there are 0 students and Olivia asks to add a subject/chapter without naming a student, ask her who the student is with "actions": [].
- If there is 1 student or an Active Student ID, use it automatically.
- If adding a full chapter on a topic (e.g. "Add a chapter to German called Chapter 4. I need to learn..."), chain create_subject (if missing), create_chapter (with learningObjectives), add_study_note (theory/explanations), add_vocabulary_items (if helpful), create_exercise_set (interactive questions + explanations), and create_practice_test in "actions" using "$LAST_SUBJECT" and "$LAST_CHAPTER".
- For multiple-choice questions, "correctAnswer" MUST match one item in "options".
- Output strictly valid JSON with double quotes and no markdown code fences.`;
}

function extractJsonObject(raw: string): ParsedBrowserAiOutput {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  const jsonSlice =
    start !== -1 && end !== -1 && end > start
      ? cleaned.slice(start, end + 1)
      : cleaned;

  try {
    const parsed = JSON.parse(jsonSlice) as {
      reply?: unknown;
      actions?: unknown;
    };
    const reply =
      typeof parsed.reply === 'string' && parsed.reply.trim()
        ? parsed.reply.trim()
        : 'Done.';
    const actions: BrowserAiAction[] = Array.isArray(parsed.actions)
      ? parsed.actions.filter(
          (a): a is BrowserAiAction =>
            Boolean(a) &&
            typeof a === 'object' &&
            typeof (a as { tool?: unknown }).tool === 'string',
        )
      : [];
    return { reply, actions };
  } catch {
    return {
      reply:
        cleaned ||
        'I had trouble formatting that request. Please try asking in shorter steps.',
      actions: [],
    };
  }
}

export async function runBrowserAiChat(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  database: StudyoraDatabase;
  context: {
    activeStudentId?: string | null;
    activeSubjectId?: string | null;
    activeChapterId?: string | null;
  };
}): Promise<ParsedBrowserAiOutput> {
  if (!cachedEngine) {
    throw new Error('Browser AI is not loaded yet.');
  }

  const systemPrompt = buildBrowserSystemPrompt(params.database, params.context);
  const recentHistory = params.history.slice(-6);

  const response = await cachedEngine.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      ...recentHistory.map((m) => ({
        role: m.role,
        content: m.text,
      })),
      { role: 'user', content: params.message },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
    max_tokens: 2048,
  });

  const rawText = response.choices[0]?.message?.content ?? '';
  return extractJsonObject(rawText);
}
