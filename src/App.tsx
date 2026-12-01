import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityBuilderModal } from './components/ActivityBuilderModal';
import {
  AiAssistantDrawer,
  type BrowserAiStatus,
} from './components/AiAssistantDrawer';
import { AuthModal, type AuthModalMode } from './components/AuthModal';
import { ChapterModal } from './components/ChapterModal';
import { ConfirmModal } from './components/ConfirmModal';
import { Level1ProfilesView } from './components/Level1ProfilesView';
import { Level2SubjectsView } from './components/Level2SubjectsView';
import { Level3ChaptersView } from './components/Level3ChaptersView';
import { Level4ChapterView } from './components/Level4ChapterView';
import { Level5ExperienceView } from './components/Level5ExperienceView';
import { StudentModal } from './components/StudentModal';
import { StudyNoteModal } from './components/StudyNoteModal';
import { SubjectModal } from './components/SubjectModal';
import { TopBar } from './components/TopBar';
import { VocabModal } from './components/VocabModal';
import type {
  ActivityKind,
  ActivityResult,
  AiExecutedAction,
  AuthSession,
  AvatarTone,
  Chapter,
  ChapterActivity,
  ChatMessage,
  LevelRoute,
  PublicStudentCard,
  QuestionItem,
  StudentProfile,
  StudyNote,
  StudyoraDatabase,
  Subject,
  SubjectColorId,
  SubjectIconId,
  VocabItem,
} from './types/studyora';
import {
  apiCreateActivity,
  apiCreateChapter,
  apiCreateNote,
  apiCreateStudent,
  apiCreateSubject,
  apiCreateVocab,
  apiDeleteActivity,
  apiDeleteChapter,
  apiDeleteNote,
  apiDeleteStudent,
  apiDeleteSubject,
  apiDeleteVocab,
  apiExecuteAiActions,
  apiMoveActivity,
  apiMoveChapter,
  apiSendAiChat,
  apiSubmitActivityResult,
  apiToggleNoteReviewed,
  apiToggleVocabMastered,
  apiUpdateActivity,
  apiUpdateChapter,
  apiUpdateNote,
  apiUpdateStudent,
  apiUpdateSubject,
  apiUpdateVocab,
  fetchAuthStatus,
  fetchWorkspace,
  type WorkspacePayload,
} from './utils/api';
import {
  detectWebGpuSupport,
  initBrowserAiEngine,
  isBrowserAiReady,
  runBrowserAiChat,
} from './utils/browserAi';
import { createEmptyDatabase } from './utils/storage';

type ConfirmState =
  | { type: 'delete-student'; student: StudentProfile }
  | { type: 'delete-subject'; subject: Subject }
  | { type: 'delete-chapter'; chapter: Chapter }
  | { type: 'delete-activity'; activity: ChapterActivity }
  | { type: 'delete-note'; note: StudyNote }
  | { type: 'delete-vocab'; vocab: VocabItem }
  | null;

export default function App() {
  const [authClaimed, setAuthClaimed] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [aiProvider, setAiProvider] = useState('Not configured');
  const [publicStudents, setPublicStudents] = useState<PublicStudentCard[]>([]);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [database, setDatabase] = useState<StudyoraDatabase>(() =>
    createEmptyDatabase(),
  );
  const [route, setRoute] = useState<LevelRoute>({ level: 1 });
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>(null);
  const [appError, setAppError] = useState('');

  // AI Assistant drawer state (Admin only)
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [browserAiStatus, setBrowserAiStatus] =
    useState<BrowserAiStatus>('checking');
  const [browserAiProgress, setBrowserAiProgress] = useState({
    text: '',
    percent: 0,
  });
  const [browserAiReason, setBrowserAiReason] = useState('');

  // CRUD Modals (Admin only)
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(
    null,
  );

  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);

  const [chapterModalOpen, setChapterModalOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);

  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [activityModalKind, setActivityModalKind] =
    useState<ActivityKind>('exercise');
  const [editingActivity, setEditingActivity] =
    useState<ChapterActivity | null>(null);

  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<StudyNote | null>(null);

  const [vocabModalOpen, setVocabModalOpen] = useState(false);
  const [editingVocab, setEditingVocab] = useState<VocabItem | null>(null);

  const [confirmState, setConfirmState] = useState<ConfirmState>(null);

  const isAdmin = session?.role === 'admin';

  const applyWorkspace = useCallback((workspace: WorkspacePayload) => {
    setDatabase((prev) => ({
      ...prev,
      students: workspace.students,
      subjects: workspace.subjects,
      chapters: workspace.chapters,
      notes: workspace.notes,
      vocabulary: workspace.vocabulary,
      activities: workspace.activities,
      results: workspace.results,
    }));
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const status = await fetchAuthStatus();
      setAuthClaimed(status.adminClaimed);
      setAiConfigured(status.aiConfigured);
      setAiProvider(status.aiProvider);
      setPublicStudents(status.students);
    } catch (err) {
      setAppError(
        err instanceof Error ? err.message : 'Unable to reach Studyora server.',
      );
    }
  }, []);

  const refreshWorkspace = useCallback(
    async (activeToken?: string) => {
      const tokenToUse = activeToken ?? session?.token;
      if (!tokenToUse) return;
      const workspace = await fetchWorkspace(tokenToUse);
      applyWorkspace(workspace);
    },
    [applyWorkspace, session?.token],
  );

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  useEffect(() => {
    if (!aiDrawerOpen || aiConfigured) return;
    if (isBrowserAiReady()) {
      setBrowserAiStatus('ready');
      setBrowserAiReason('');
      return;
    }

    let cancelled = false;
    setBrowserAiStatus((prev) => (prev === 'loading' ? prev : 'checking'));

    void detectWebGpuSupport().then((check) => {
      if (cancelled) return;
      if (check.supported) {
        setBrowserAiStatus((prev) =>
          prev === 'loading' || prev === 'ready' ? prev : 'idle',
        );
        setBrowserAiReason('');
      } else {
        setBrowserAiStatus('unsupported');
        setBrowserAiReason(
          check.reason ?? 'WebGPU is not supported in this browser.',
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, [aiConfigured, aiDrawerOpen]);

  const navigate = useCallback(
    (nextRoute: LevelRoute) => {
      if (session?.role === 'student' && session.studentId) {
        if (nextRoute.level === 1) {
          // Students returning to profile selection sign out so they cannot browse other profiles
          setSession(null);
          setDatabase(createEmptyDatabase());
          setRoute({ level: 1 });
          void refreshAuthStatus();
          return;
        }
        if (nextRoute.studentId !== session.studentId) {
          setRoute({ level: 2, studentId: session.studentId });
          return;
        }
      }
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [refreshAuthStatus, session],
  );

  const handleAuthenticated = async (newSession: AuthSession) => {
    setSession(newSession);
    setAuthModalMode(null);
    setAppError('');
    try {
      const workspace = await fetchWorkspace(newSession.token);
      applyWorkspace(workspace);
      await refreshAuthStatus();
      if (newSession.role === 'student' && newSession.studentId) {
        setRoute({ level: 2, studentId: newSession.studentId });
      } else {
        setRoute({ level: 1 });
      }
    } catch (err) {
      setAppError(
        err instanceof Error ? err.message : 'Failed to load workspace.',
      );
    }
  };

  const handleSignOut = () => {
    setSession(null);
    setDatabase(createEmptyDatabase());
    setRoute({ level: 1 });
    setAiDrawerOpen(false);
    setChatMessages([]);
    setAiError('');
    setAppError('');
    void refreshAuthStatus();
  };

  const activeStudent = useMemo(() => {
    if (route.level === 1) return null;
    return database.students.find((s) => s.id === route.studentId) ?? null;
  }, [database.students, route]);

  const activeSubject = useMemo(() => {
    if (route.level === 3 || route.level === 4 || route.level === 5) {
      return database.subjects.find((s) => s.id === route.subjectId) ?? null;
    }
    return null;
  }, [database.subjects, route]);

  const activeChapter = useMemo(() => {
    if (route.level === 4 || route.level === 5) {
      return database.chapters.find((c) => c.id === route.chapterId) ?? null;
    }
    return null;
  }, [database.chapters, route]);

  const activeActivity = useMemo(() => {
    if (route.level !== 5) return null;
    return database.activities.find((a) => a.id === route.activityId) ?? null;
  }, [database.activities, route]);

  const activeResult = useMemo(() => {
    if (route.level !== 5 || !route.resultId) return null;
    return database.results.find((r) => r.id === route.resultId) ?? null;
  }, [database.results, route]);

  const runAdminMutation = async (fn: (token: string) => Promise<void>) => {
    if (!session || session.role !== 'admin') return;
    setAppError('');
    try {
      await fn(session.token);
      await refreshWorkspace(session.token);
    } catch (err) {
      setAppError(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  // --- LEVEL 1: STUDENT PROFILE CRUD (Admin Only) ---
  const handleSaveStudent = async (data: {
    name: string;
    studyLevel: string;
    goal: string;
    avatarTone: AvatarTone;
    passcode?: string;
  }) => {
    if (!session || session.role !== 'admin') return;
    setAppError('');
    try {
      if (editingStudent) {
        await apiUpdateStudent(session.token, editingStudent.id, data);
        await refreshWorkspace(session.token);
      } else {
        const created = await apiCreateStudent(session.token, data);
        await refreshWorkspace(session.token);
        setRoute({ level: 2, studentId: created.id });
      }
      await refreshAuthStatus();
      setStudentModalOpen(false);
      setEditingStudent(null);
    } catch (err) {
      setAppError(
        err instanceof Error ? err.message : 'Failed to save student profile.',
      );
    }
  };

  // --- LEVEL 2: SUBJECT CRUD (Admin Only) ---
  const handleSaveSubject = async (data: {
    name: string;
    code: string;
    description: string;
    color: SubjectColorId;
    icon: SubjectIconId;
  }) => {
    if (!activeStudent) return;
    await runAdminMutation(async (token) => {
      if (editingSubject) {
        await apiUpdateSubject(token, editingSubject.id, data);
      } else {
        await apiCreateSubject(token, { studentId: activeStudent.id, ...data });
      }
      setSubjectModalOpen(false);
      setEditingSubject(null);
    });
  };

  // --- LEVEL 3: CHAPTER CRUD & ORDERING (Admin Only) ---
  const handleSaveChapter = async (data: {
    title: string;
    description: string;
    learningObjectives: string[];
  }) => {
    if (!activeSubject) return;
    await runAdminMutation(async (token) => {
      if (editingChapter) {
        await apiUpdateChapter(token, editingChapter.id, data);
      } else {
        await apiCreateChapter(token, { subjectId: activeSubject.id, ...data });
      }
      setChapterModalOpen(false);
      setEditingChapter(null);
    });
  };

  const handleMoveChapter = (chapterId: string, direction: 'up' | 'down') => {
    void runAdminMutation(async (token) => {
      await apiMoveChapter(token, chapterId, direction);
    });
  };

  // --- LEVEL 4: ACTIVITIES, NOTES, VOCABULARY ---
  const handleSaveActivity = async (data: {
    kind: ActivityKind;
    title: string;
    description: string;
    passingScore: number;
    questions: QuestionItem[];
  }) => {
    if (!activeChapter) return;
    await runAdminMutation(async (token) => {
      if (editingActivity) {
        await apiUpdateActivity(token, editingActivity.id, {
          title: data.title,
          description: data.description,
          passingScore: data.passingScore,
          questions: data.questions,
        });
      } else {
        await apiCreateActivity(token, {
          chapterId: activeChapter.id,
          ...data,
        });
      }
      setActivityModalOpen(false);
      setEditingActivity(null);
    });
  };

  const handleMoveActivity = (activityId: string, direction: 'up' | 'down') => {
    void runAdminMutation(async (token) => {
      await apiMoveActivity(token, activityId, direction);
    });
  };

  const handleSaveNote = async (data: {
    title: string;
    content: string;
    keyTakeaways: string[];
  }) => {
    if (!activeChapter) return;
    await runAdminMutation(async (token) => {
      if (editingNote) {
        await apiUpdateNote(token, editingNote.id, data);
      } else {
        await apiCreateNote(token, { chapterId: activeChapter.id, ...data });
      }
      setNoteModalOpen(false);
      setEditingNote(null);
    });
  };

  const handleToggleNoteReviewed = async (noteId: string) => {
    if (!session) return;
    try {
      await apiToggleNoteReviewed(session.token, noteId);
      await refreshWorkspace(session.token);
    } catch (err) {
      setAppError(
        err instanceof Error ? err.message : 'Failed to update note status.',
      );
    }
  };

  const handleSaveVocab = async (data: {
    term: string;
    definition: string;
    example: string;
  }) => {
    if (!activeChapter) return;
    await runAdminMutation(async (token) => {
      if (editingVocab) {
        await apiUpdateVocab(token, editingVocab.id, data);
      } else {
        await apiCreateVocab(token, { chapterId: activeChapter.id, ...data });
      }
      setVocabModalOpen(false);
      setEditingVocab(null);
    });
  };

  const handleToggleVocabMastered = async (vocabId: string) => {
    if (!session) return;
    try {
      await apiToggleVocabMastered(session.token, vocabId);
      await refreshWorkspace(session.token);
    } catch (err) {
      setAppError(
        err instanceof Error
          ? err.message
          : 'Failed to update vocabulary status.',
      );
    }
  };

  // --- LEVEL 5: SUBMIT & GRADE RESULT ON SERVER ---
  const handleSubmitAnswers = async (
    answers: Record<string, string>,
    durationSeconds: number,
  ): Promise<ActivityResult> => {
    if (!session || !activeActivity) {
      throw new Error('Sign in required to submit answers.');
    }
    const result = await apiSubmitActivityResult(session.token, {
      activityId: activeActivity.id,
      answers,
      durationSeconds,
    });
    await refreshWorkspace(session.token);
    setRoute((prev) =>
      prev.level === 5 ? { ...prev, resultId: result.id } : prev,
    );
    return result;
  };

  // --- ADMIN AI ASSISTANT CHAT ---
  const handleEnableBrowserAi = async () => {
    if (browserAiStatus === 'loading' || browserAiStatus === 'ready') return;
    setAiError('');
    setBrowserAiStatus('loading');
    setBrowserAiProgress({
      text: 'Initializing local Browser AI model...',
      percent: 0,
    });
    try {
      await initBrowserAiEngine((progressText, percent) => {
        setBrowserAiProgress({ text: progressText, percent });
      });
      setBrowserAiStatus('ready');
      setBrowserAiReason('');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to load Browser AI model.';
      setBrowserAiStatus('unsupported');
      setBrowserAiReason(msg);
      setAiError(msg);
    }
  };

  const handleSendAiMessage = async (text: string) => {
    if (!session || session.role !== 'admin' || aiLoading) return;
    if (!aiConfigured && browserAiStatus === 'unsupported') {
      setAiError(
        browserAiReason ||
          'Browser AI requires WebGPU, and no free cloud key (GROQ_API_KEY / OPENROUTER_API_KEY) is configured.',
      );
      return;
    }

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };
    const historySnapshot = chatMessages.map((m) => ({
      role: m.role,
      text: m.text,
    }));
    const context = {
      activeStudentId: activeStudent?.id ?? null,
      activeSubjectId: activeSubject?.id ?? null,
      activeChapterId: activeChapter?.id ?? null,
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setAiLoading(true);
    setAiError('');

    try {
      if (aiConfigured) {
        const response = await apiSendAiChat(session.token, {
          message: text,
          history: historySnapshot,
          context,
        });

        applyWorkspace(response.workspace);
        await refreshAuthStatus();

        const assistantMsg: ChatMessage = {
          id: `msg_${Date.now()}_a`,
          role: 'assistant',
          text: response.reply,
          actions: response.actions,
          timestamp: new Date().toISOString(),
        };
        setChatMessages((prev) => [...prev, assistantMsg]);
      } else {
        if (!isBrowserAiReady()) {
          setBrowserAiStatus('loading');
          setBrowserAiProgress({
            text: 'Initializing local Browser AI model...',
            percent: 0,
          });
          await initBrowserAiEngine((progressText, percent) => {
            setBrowserAiProgress({ text: progressText, percent });
          });
          setBrowserAiStatus('ready');
        }

        const browserOutput = await runBrowserAiChat({
          message: text,
          history: historySnapshot,
          database,
          context,
        });

        let executedActions: AiExecutedAction[] = [];
        if (browserOutput.actions.length > 0) {
          const execRes = await apiExecuteAiActions(session.token, {
            actions: browserOutput.actions,
            context,
          });
          applyWorkspace(execRes.workspace);
          await refreshAuthStatus();
          executedActions = execRes.actions;
          if (execRes.errors.length > 0) {
            setAiError(execRes.errors.join(' · '));
          }
        }

        const assistantMsg: ChatMessage = {
          id: `msg_${Date.now()}_a`,
          role: 'assistant',
          text: browserOutput.reply,
          actions: executedActions,
          timestamp: new Date().toISOString(),
        };
        setChatMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'AI assistant request failed.';
      if (!aiConfigured && !isBrowserAiReady()) {
        setBrowserAiStatus('idle');
      }
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  };

  // --- DELETE CONFIRMATION HANDLER (Admin Only) ---
  const handleConfirmDelete = async () => {
    if (!confirmState || !session || session.role !== 'admin') return;
    const current = confirmState;
    setConfirmState(null);

    await runAdminMutation(async (token) => {
      if (current.type === 'delete-student') {
        await apiDeleteStudent(token, current.student.id);
        await refreshAuthStatus();
        if (route.level !== 1 && route.studentId === current.student.id) {
          setRoute({ level: 1 });
        }
      } else if (current.type === 'delete-subject') {
        await apiDeleteSubject(token, current.subject.id);
        if (
          (route.level === 3 || route.level === 4 || route.level === 5) &&
          route.subjectId === current.subject.id
        ) {
          setRoute({ level: 2, studentId: route.studentId });
        }
      } else if (current.type === 'delete-chapter') {
        await apiDeleteChapter(token, current.chapter.id);
        if (
          (route.level === 4 || route.level === 5) &&
          route.chapterId === current.chapter.id
        ) {
          setRoute({
            level: 3,
            studentId: route.studentId,
            subjectId: route.subjectId,
          });
        }
      } else if (current.type === 'delete-activity') {
        await apiDeleteActivity(token, current.activity.id);
      } else if (current.type === 'delete-note') {
        await apiDeleteNote(token, current.note.id);
      } else if (current.type === 'delete-vocab') {
        await apiDeleteVocab(token, current.vocab.id);
      }
    });
  };

  const getConfirmCopy = () => {
    if (!confirmState) return { title: '', description: '', label: 'Delete' };
    switch (confirmState.type) {
      case 'delete-student':
        return {
          title: `Delete student "${confirmState.student.name}"?`,
          description:
            'This will permanently remove this student profile along with all of their subjects, chapters, materials, and test results.',
          label: 'Delete Profile',
        };
      case 'delete-subject':
        return {
          title: `Delete subject "${confirmState.subject.name}"?`,
          description:
            'All chapters, study notes, vocabulary lists, exercises, and tests inside this subject will be deleted.',
          label: 'Delete Subject',
        };
      case 'delete-chapter':
        return {
          title: `Delete chapter "${confirmState.chapter.title}"?`,
          description:
            'All exercises, tests, study notes, and vocabulary inside this chapter will be deleted.',
          label: 'Delete Chapter',
        };
      case 'delete-activity':
        return {
          title: `Delete "${confirmState.activity.title}"?`,
          description:
            'This item and its saved score history will be removed from the chapter.',
          label: 'Delete',
        };
      case 'delete-note':
        return {
          title: `Delete note "${confirmState.note.title}"?`,
          description: 'This study note will be removed from the chapter.',
          label: 'Delete Note',
        };
      case 'delete-vocab':
        return {
          title: `Delete term "${confirmState.vocab.term}"?`,
          description: 'This vocabulary term will be removed from the chapter.',
          label: 'Delete Term',
        };
    }
  };

  const confirmCopy = getConfirmCopy();

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FC] text-[#172033]">
      <TopBar
        route={route}
        session={session}
        adminClaimed={authClaimed}
        activeStudent={activeStudent}
        activeSubject={activeSubject}
        activeChapter={activeChapter}
        activeActivity={activeActivity}
        onNavigate={navigate}
        onOpenAdminAuth={() =>
          setAuthModalMode({ type: authClaimed ? 'admin-login' : 'admin-setup' })
        }
        onOpenAiAssistant={() => {
          if (isAdmin) setAiDrawerOpen(true);
        }}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
        {appError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626] flex items-center justify-between gap-4"
          >
            <span>{appError}</span>
            <button
              type="button"
              onClick={() => setAppError('')}
              className="text-xs font-semibold underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* LEVEL 1: WELCOME / STUDENT SELECTION */}
        {route.level === 1 && (
          <Level1ProfilesView
            isAdmin={isAdmin}
            adminClaimed={authClaimed}
            publicStudents={publicStudents}
            database={database}
            onSelectStudent={(student) => {
              if (isAdmin) {
                navigate({ level: 2, studentId: student.id });
              } else {
                setAuthModalMode({ type: 'student-login', student });
              }
            }}
            onOpenAdminAuth={() =>
              setAuthModalMode({
                type: authClaimed ? 'admin-login' : 'admin-setup',
              })
            }
            onOpenAiAssistant={() => {
              if (isAdmin) setAiDrawerOpen(true);
            }}
            onAddStudent={() => {
              setEditingStudent(null);
              setStudentModalOpen(true);
            }}
            onEditStudent={(student) => {
              setEditingStudent(student);
              setStudentModalOpen(true);
            }}
            onDeleteStudent={(student) =>
              setConfirmState({ type: 'delete-student', student })
            }
          />
        )}

        {/* LEVEL 2: SUBJECTS */}
        {route.level === 2 && activeStudent && (
          <Level2SubjectsView
            isAdmin={isAdmin}
            student={activeStudent}
            database={database}
            onBackToProfiles={() => {
              if (isAdmin) {
                navigate({ level: 1 });
              } else {
                handleSignOut();
              }
            }}
            onSelectSubject={(subjectId) =>
              navigate({ level: 3, studentId: activeStudent.id, subjectId })
            }
            onAddSubject={() => {
              setEditingSubject(null);
              setSubjectModalOpen(true);
            }}
            onEditSubject={(subject) => {
              setEditingSubject(subject);
              setSubjectModalOpen(true);
            }}
            onDeleteSubject={(subject) =>
              setConfirmState({ type: 'delete-subject', subject })
            }
          />
        )}

        {/* LEVEL 3: CHAPTERS */}
        {route.level === 3 && activeStudent && activeSubject && (
          <Level3ChaptersView
            isAdmin={isAdmin}
            subject={activeSubject}
            database={database}
            onBackToSubjects={() =>
              navigate({ level: 2, studentId: activeStudent.id })
            }
            onEditSubject={() => {
              setEditingSubject(activeSubject);
              setSubjectModalOpen(true);
            }}
            onSelectChapter={(chapterId) =>
              navigate({
                level: 4,
                studentId: activeStudent.id,
                subjectId: activeSubject.id,
                chapterId,
                tab: 'exercises',
              })
            }
            onAddChapter={() => {
              setEditingChapter(null);
              setChapterModalOpen(true);
            }}
            onEditChapter={(chapter) => {
              setEditingChapter(chapter);
              setChapterModalOpen(true);
            }}
            onDeleteChapter={(chapter) =>
              setConfirmState({ type: 'delete-chapter', chapter })
            }
            onMoveChapter={handleMoveChapter}
          />
        )}

        {/* LEVEL 4: EXERCISES, TESTS, STUDY NOTES, VOCABULARY */}
        {route.level === 4 &&
          activeStudent &&
          activeSubject &&
          activeChapter && (
            <Level4ChapterView
              isAdmin={isAdmin}
              subject={activeSubject}
              chapter={activeChapter}
              database={database}
              activeTab={route.tab ?? 'exercises'}
              onTabChange={(tab) =>
                setRoute({
                  level: 4,
                  studentId: activeStudent.id,
                  subjectId: activeSubject.id,
                  chapterId: activeChapter.id,
                  tab,
                })
              }
              onBackToChapters={() =>
                navigate({
                  level: 3,
                  studentId: activeStudent.id,
                  subjectId: activeSubject.id,
                })
              }
              onEditChapter={() => {
                setEditingChapter(activeChapter);
                setChapterModalOpen(true);
              }}
              onAddActivity={(kind) => {
                setEditingActivity(null);
                setActivityModalKind(kind);
                setActivityModalOpen(true);
              }}
              onEditActivity={(activity) => {
                setEditingActivity(activity);
                setActivityModalKind(activity.kind);
                setActivityModalOpen(true);
              }}
              onDeleteActivity={(activity) =>
                setConfirmState({ type: 'delete-activity', activity })
              }
              onMoveActivity={handleMoveActivity}
              onOpenActivity={(activity, result) =>
                navigate({
                  level: 5,
                  studentId: activeStudent.id,
                  subjectId: activeSubject.id,
                  chapterId: activeChapter.id,
                  activityId: activity.id,
                  resultId: result?.id,
                })
              }
              onAddNote={() => {
                setEditingNote(null);
                setNoteModalOpen(true);
              }}
              onEditNote={(note) => {
                setEditingNote(note);
                setNoteModalOpen(true);
              }}
              onDeleteNote={(note) =>
                setConfirmState({ type: 'delete-note', note })
              }
              onToggleNoteReviewed={handleToggleNoteReviewed}
              onAddVocab={() => {
                setEditingVocab(null);
                setVocabModalOpen(true);
              }}
              onEditVocab={(vocab) => {
                setEditingVocab(vocab);
                setVocabModalOpen(true);
              }}
              onDeleteVocab={(vocab) =>
                setConfirmState({ type: 'delete-vocab', vocab })
              }
              onToggleVocabMastered={handleToggleVocabMastered}
            />
          )}

        {/* LEVEL 5: EXERCISE & TEST EXPERIENCE (QUESTIONS & RESULTS) */}
        {route.level === 5 &&
          activeStudent &&
          activeSubject &&
          activeChapter &&
          activeActivity && (
            <Level5ExperienceView
              subject={activeSubject}
              chapter={activeChapter}
              activity={activeActivity}
              initialResult={activeResult}
              onBackToChapter={() =>
                navigate({
                  level: 4,
                  studentId: activeStudent.id,
                  subjectId: activeSubject.id,
                  chapterId: activeChapter.id,
                  tab: activeActivity.kind === 'test' ? 'tests' : 'exercises',
                })
              }
              onSubmitAnswers={handleSubmitAnswers}
            />
          )}
      </main>

      <footer className="border-t border-[#E2E8F2] bg-white/80">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#55637A]">
          <p>
            <span className="font-display font-semibold text-[#172033]">
              Studyora
            </span>
            <span aria-hidden="true"> · </span>
            Your learning, your way.
          </p>
          <p>
            All profiles, chapters, learning objectives, and progress are stored securely in the database.
          </p>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal
        mode={authModalMode}
        onClose={() => setAuthModalMode(null)}
        onAuthenticated={handleAuthenticated}
      />

      {/* AI Assistant Drawer (Olivia Admin Only) */}
      {isAdmin && (
        <AiAssistantDrawer
          open={aiDrawerOpen}
          onClose={() => setAiDrawerOpen(false)}
          aiConfigured={aiConfigured}
          aiProvider={aiProvider}
          browserAiStatus={browserAiStatus}
          browserAiProgress={browserAiProgress}
          browserAiReason={browserAiReason}
          onEnableBrowserAi={() => {
            void handleEnableBrowserAi();
          }}
          messages={chatMessages}
          loading={aiLoading}
          error={aiError}
          activeStudent={activeStudent}
          activeSubject={activeSubject}
          activeChapter={activeChapter}
          onSendMessage={handleSendAiMessage}
          onClearChat={() => {
            setChatMessages([]);
            setAiError('');
          }}
          onNavigateFromAction={(targetRoute) => {
            setAiDrawerOpen(false);
            navigate(targetRoute);
          }}
        />
      )}

      {/* Admin CRUD Modals */}
      {isAdmin && (
        <>
          <StudentModal
            open={studentModalOpen}
            editingStudent={editingStudent}
            onClose={() => {
              setStudentModalOpen(false);
              setEditingStudent(null);
            }}
            onSave={handleSaveStudent}
          />

          <SubjectModal
            open={subjectModalOpen}
            editingSubject={editingSubject}
            onClose={() => {
              setSubjectModalOpen(false);
              setEditingSubject(null);
            }}
            onSave={handleSaveSubject}
          />

          <ChapterModal
            open={chapterModalOpen}
            editingChapter={editingChapter}
            subjectName={activeSubject?.name ?? ''}
            onClose={() => {
              setChapterModalOpen(false);
              setEditingChapter(null);
            }}
            onSave={handleSaveChapter}
          />

          <ActivityBuilderModal
            open={activityModalOpen}
            kind={activityModalKind}
            editingActivity={editingActivity}
            onClose={() => {
              setActivityModalOpen(false);
              setEditingActivity(null);
            }}
            onSave={handleSaveActivity}
          />

          <StudyNoteModal
            open={noteModalOpen}
            editingNote={editingNote}
            onClose={() => {
              setNoteModalOpen(false);
              setEditingNote(null);
            }}
            onSave={handleSaveNote}
          />

          <VocabModal
            open={vocabModalOpen}
            editingVocab={editingVocab}
            onClose={() => {
              setVocabModalOpen(false);
              setEditingVocab(null);
            }}
            onSave={handleSaveVocab}
          />

          <ConfirmModal
            open={Boolean(confirmState)}
            title={confirmCopy.title}
            description={confirmCopy.description}
            confirmLabel={confirmCopy.label}
            onConfirm={handleConfirmDelete}
            onCancel={() => setConfirmState(null)}
          />
        </>
      )}
    </div>
  );
}
