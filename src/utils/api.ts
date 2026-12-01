import type {
  ActivityKind,
  ActivityResult,
  AiExecutedAction,
  AuthSession,
  AvatarTone,
  PublicStudentCard,
  QuestionItem,
  StudyoraDatabase,
  SubjectColorId,
  SubjectIconId,
} from '../types/studyora';

export interface AuthStatusResponse {
  adminClaimed: boolean;
  hasEnvPasscode: boolean;
  aiConfigured: boolean;
  aiProvider: string;
  students: PublicStudentCard[];
}

export type WorkspacePayload = Omit<StudyoraDatabase, 'version' | 'route'>;

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export function fetchAuthStatus(): Promise<AuthStatusResponse> {
  return requestJson<AuthStatusResponse>('/api/auth/status');
}

export async function setupAdminPasscode(passcode: string): Promise<AuthSession> {
  const res = await requestJson<{ session: AuthSession }>('/api/auth/admin/setup', {
    method: 'POST',
    body: JSON.stringify({ passcode }),
  });
  return res.session;
}

export async function loginAsAdmin(passcode: string): Promise<AuthSession> {
  const res = await requestJson<{ session: AuthSession }>('/api/auth/admin/login', {
    method: 'POST',
    body: JSON.stringify({ passcode }),
  });
  return res.session;
}

export async function claimStudentPasscode(
  studentId: string,
  passcode: string,
): Promise<AuthSession> {
  const res = await requestJson<{ session: AuthSession }>(
    '/api/auth/student/claim',
    {
      method: 'POST',
      body: JSON.stringify({ studentId, passcode }),
    },
  );
  return res.session;
}

export async function loginAsStudent(
  studentId: string,
  passcode: string,
): Promise<AuthSession> {
  const res = await requestJson<{ session: AuthSession }>(
    '/api/auth/student/login',
    {
      method: 'POST',
      body: JSON.stringify({ studentId, passcode }),
    },
  );
  return res.session;
}

export async function fetchWorkspace(token: string): Promise<WorkspacePayload> {
  const res = await requestJson<{ workspace: WorkspacePayload }>(
    '/api/workspace',
    { method: 'GET' },
    token,
  );
  return res.workspace;
}

export async function apiCreateStudent(
  token: string,
  data: {
    name: string;
    studyLevel: string;
    goal: string;
    avatarTone: AvatarTone;
    passcode?: string;
  },
): Promise<{ id: string }> {
  return requestJson('/api/students', {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

export async function apiUpdateStudent(
  token: string,
  id: string,
  data: {
    name: string;
    studyLevel: string;
    goal: string;
    avatarTone: AvatarTone;
    passcode?: string;
  },
): Promise<void> {
  await requestJson(`/api/students/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }, token);
}

export async function apiDeleteStudent(token: string, id: string): Promise<void> {
  await requestJson(
    `/api/students/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token,
  );
}

export async function apiCreateSubject(
  token: string,
  data: {
    studentId: string;
    name: string;
    code: string;
    description: string;
    color: SubjectColorId;
    icon: SubjectIconId;
  },
): Promise<{ id: string }> {
  return requestJson('/api/subjects', {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

export async function apiUpdateSubject(
  token: string,
  id: string,
  data: {
    name: string;
    code: string;
    description: string;
    color: SubjectColorId;
    icon: SubjectIconId;
  },
): Promise<void> {
  await requestJson(`/api/subjects/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }, token);
}

export async function apiDeleteSubject(token: string, id: string): Promise<void> {
  await requestJson(
    `/api/subjects/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token,
  );
}

export async function apiCreateChapter(
  token: string,
  data: {
    subjectId: string;
    title: string;
    description: string;
    learningObjectives: string[];
  },
): Promise<{ id: string }> {
  return requestJson('/api/chapters', {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

export async function apiUpdateChapter(
  token: string,
  id: string,
  data: {
    title: string;
    description: string;
    learningObjectives: string[];
  },
): Promise<void> {
  await requestJson(`/api/chapters/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }, token);
}

export async function apiMoveChapter(
  token: string,
  id: string,
  direction: 'up' | 'down',
): Promise<void> {
  await requestJson(`/api/chapters/${encodeURIComponent(id)}/move`, {
    method: 'POST',
    body: JSON.stringify({ direction }),
  }, token);
}

export async function apiDeleteChapter(token: string, id: string): Promise<void> {
  await requestJson(
    `/api/chapters/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token,
  );
}

export async function apiCreateActivity(
  token: string,
  data: {
    chapterId: string;
    kind: ActivityKind;
    title: string;
    description: string;
    passingScore: number;
    questions: QuestionItem[];
  },
): Promise<{ id: string }> {
  return requestJson('/api/activities', {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

export async function apiUpdateActivity(
  token: string,
  id: string,
  data: {
    title: string;
    description: string;
    passingScore: number;
    questions: QuestionItem[];
  },
): Promise<void> {
  await requestJson(`/api/activities/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }, token);
}

export async function apiMoveActivity(
  token: string,
  id: string,
  direction: 'up' | 'down',
): Promise<void> {
  await requestJson(`/api/activities/${encodeURIComponent(id)}/move`, {
    method: 'POST',
    body: JSON.stringify({ direction }),
  }, token);
}

export async function apiDeleteActivity(token: string, id: string): Promise<void> {
  await requestJson(
    `/api/activities/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token,
  );
}

export async function apiCreateNote(
  token: string,
  data: {
    chapterId: string;
    title: string;
    content: string;
    keyTakeaways: string[];
  },
): Promise<{ id: string }> {
  return requestJson('/api/notes', {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

export async function apiUpdateNote(
  token: string,
  id: string,
  data: {
    title: string;
    content: string;
    keyTakeaways: string[];
  },
): Promise<void> {
  await requestJson(`/api/notes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }, token);
}

export async function apiDeleteNote(token: string, id: string): Promise<void> {
  await requestJson(
    `/api/notes/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token,
  );
}

export async function apiToggleNoteReviewed(
  token: string,
  id: string,
): Promise<void> {
  await requestJson(
    `/api/notes/${encodeURIComponent(id)}/toggle-review`,
    { method: 'POST' },
    token,
  );
}

export async function apiCreateVocab(
  token: string,
  data: {
    chapterId: string;
    term: string;
    definition: string;
    example: string;
  },
): Promise<{ id: string }> {
  return requestJson('/api/vocab', {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

export async function apiUpdateVocab(
  token: string,
  id: string,
  data: {
    term: string;
    definition: string;
    example: string;
  },
): Promise<void> {
  await requestJson(`/api/vocab/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }, token);
}

export async function apiDeleteVocab(token: string, id: string): Promise<void> {
  await requestJson(
    `/api/vocab/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token,
  );
}

export async function apiToggleVocabMastered(
  token: string,
  id: string,
): Promise<void> {
  await requestJson(
    `/api/vocab/${encodeURIComponent(id)}/toggle-mastered`,
    { method: 'POST' },
    token,
  );
}

export async function apiSubmitActivityResult(
  token: string,
  data: {
    activityId: string;
    answers: Record<string, string>;
    durationSeconds: number;
  },
): Promise<ActivityResult> {
  const res = await requestJson<{ result: ActivityResult }>(
    '/api/results',
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
    token,
  );
  return res.result;
}

export async function apiSendAiChat(
  token: string,
  payload: {
    message: string;
    history: Array<{ role: 'user' | 'assistant'; text: string }>;
    context: {
      activeStudentId?: string | null;
      activeSubjectId?: string | null;
      activeChapterId?: string | null;
    };
  },
): Promise<{
  reply: string;
  actions: AiExecutedAction[];
  workspace: WorkspacePayload;
}> {
  return requestJson('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export async function apiExecuteAiActions(
  token: string,
  payload: {
    actions: Array<{ tool: string; args: Record<string, unknown> }>;
    context: {
      activeStudentId?: string | null;
      activeSubjectId?: string | null;
      activeChapterId?: string | null;
    };
  },
): Promise<{
  actions: AiExecutedAction[];
  errors: string[];
  workspace: WorkspacePayload;
}> {
  return requestJson('/api/ai/execute', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}
