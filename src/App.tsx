import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Student, ChapterProgress, ExamConfig } from './types';
import { CURRICULUM_DATA } from './data/curriculum';
import { useExamSecurity } from './hooks/useExamSecurity';
import { useIdleTimeout } from './hooks/useIdleTimeout';
import {
  IDLE_TIMEOUT_MS,
  STORAGE_KEYS,
  clearStudentLocalCache,
  createDefaultProgressList,
  generateSessionToken,
  sanitizeStartupCache,
  touchStudentActivity,
} from './utils/sessionStorage';
import { fetchExamConfig, syncStudentSession } from './services/supabaseApi';
import { Header } from './components/Header';
import { LoginScreen } from './components/LoginScreen';
import { ChapterNav } from './components/ChapterNav';
import { MaterialView } from './components/MaterialView';
import { QuizView } from './components/QuizView';
import { PythonPlayground } from './components/PythonPlayground';
import { CertificateView } from './components/CertificateView';
import { ViolationModal } from './components/ViolationModal';
import { ViolationLogModal } from './components/ViolationLogModal';
import { AdminDashboard } from './components/AdminDashboard';

function checkIsAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname.toLowerCase().startsWith('/admin') ||
    window.location.hash.toLowerCase() === '#admin'
  );
}

export default function App() {
  // Run cache sanitization synchronously once before reading student/progress/violations
  const [startupNotice, setStartupNotice] = useState<string | null>(() => {
    const { wasExpired } = sanitizeStartupCache();
    return wasExpired
      ? 'Sesi belajar sebelumnya otomatis berakhir dan cache/riwayat telah dibersihkan karena tidak ada aktivitas selama 20 menit.'
      : null;
  });

  // Admin view routing (/admin or #admin)
  const [isAdminView, setIsAdminView] = useState<boolean>(() => checkIsAdminPath());

  useEffect(() => {
    const syncRoute = () => setIsAdminView(checkIsAdminPath());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const openAdmin = useCallback(() => {
    try {
      window.history.pushState({}, '', '/admin');
    } catch {
      window.location.hash = '#admin';
    }
    setIsAdminView(true);
  }, []);

  // Exam config (controls Mode Ulangan Harian & hide_material / Pure Compiler mode)
  const [examConfig, setExamConfig] = useState<ExamConfig | null>(null);
  const isPureCompilerMode = Boolean(examConfig?.hide_material);

  const refreshExamConfig = useCallback(async () => {
    const cfg = await fetchExamConfig();
    if (cfg) setExamConfig(cfg);
    return cfg;
  }, []);

  useEffect(() => {
    refreshExamConfig();
  }, [refreshExamConfig]);

  const closeAdmin = useCallback(() => {
    try {
      window.history.pushState({}, '', '/');
    } catch {
      window.location.hash = '';
    }
    setIsAdminView(false);
    refreshExamConfig();
  }, [refreshExamConfig]);

  // Student login state
  const [student, setStudent] = useState<Student | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.STUDENT);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Chapter progress state
  const [progressList, setProgressList] = useState<ChapterProgress[]>(() => {
    try {
      const savedStudent = localStorage.getItem(STORAGE_KEYS.STUDENT);
      if (savedStudent) {
        const saved = localStorage.getItem(STORAGE_KEYS.PROGRESS);
        if (saved) return JSON.parse(saved);
      }
    } catch {
      // fallback
    }
    return createDefaultProgressList();
  });

  // Navigation states
  const [activeTab, setActiveTab] = useState<'curriculum' | 'playground' | 'certificate'>('curriculum');
  const [currentChapterId, setCurrentChapterId] = useState<number>(1);
  const [currentMode, setCurrentMode] = useState<'material' | 'quiz'>('material');
  const [isViolationLogOpen, setIsViolationLogOpen] = useState<boolean>(false);

  // Force Pure Compiler view whenever hide_material is active
  useEffect(() => {
    if (isPureCompilerMode && activeTab !== 'playground') {
      setActiveTab('playground');
    }
  }, [isPureCompilerMode, activeTab]);

  // Security hook (anti-cheat: fullscreen, tab-switching, app-blur) - paused on Admin page
  const {
    isFullscreen,
    violations,
    activeAlert,
    enterFullscreen,
    exitFullscreen,
    dismissAlert,
    resetViolations,
  } = useExamSecurity({
    isActive: !!student && !isAdminView,
    onViolation: (record) => {
      // Update student's violation tally
      setStudent((prev) => {
        if (!prev) return null;
        const updated = {
          ...prev,
          totalViolations: prev.totalViolations + 1,
          violationsList: [record, ...prev.violationsList],
        };
        try {
          localStorage.setItem(STORAGE_KEYS.STUDENT, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
    },
  });

  // Keep refs for latest values in timeout/logout callbacks
  const latestStateRef = useRef({ student, progressList, violations });
  latestStateRef.current = { student, progressList, violations };

  // Handle 20-minute inactivity auto-clear
  const handleIdleTimeout = useCallback(() => {
    const { student: curStudent, progressList: curProgress, violations: curViolations } =
      latestStateRef.current;

    if (curStudent) {
      syncStudentSession(curStudent, curProgress, curViolations, 'idle_timeout').catch(
        () => {}
      );
    }

    exitFullscreen();
    clearStudentLocalCache();
    resetViolations();
    setStudent(null);
    setProgressList(createDefaultProgressList());
    setActiveTab('curriculum');
    setCurrentChapterId(1);
    setCurrentMode('material');
    setIsViolationLogOpen(false);
    setStartupNotice(
      'Sesi sebelumnya otomatis berakhir dan cache/riwayat telah dibersihkan karena tidak ada aktivitas selama 20 menit.'
    );
  }, [exitFullscreen, resetViolations]);

  useIdleTimeout({
    isActive: !!student && !isAdminView,
    timeoutMs: IDLE_TIMEOUT_MS,
    onTimeout: handleIdleTimeout,
  });

  // Sync progress to localStorage ONLY when a student is logged in
  useEffect(() => {
    if (!student) return;
    try {
      localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(progressList));
    } catch {
      // ignore
    }
  }, [student, progressList]);

  // Debounced sync of student session, quiz scores, and violations to Supabase
  useEffect(() => {
    if (!student || isAdminView) return;
    const timer = window.setTimeout(() => {
      syncStudentSession(student, progressList, violations, 'active').catch(() => {});
    }, 800);
    return () => window.clearTimeout(timer);
  }, [student, progressList, violations, isAdminView]);

  // Handle Login — strictly isolate new student from any leftover cache
  const handleLogin = async (newStudent: Student) => {
    clearStudentLocalCache();
    resetViolations();

    const freshProgress = createDefaultProgressList();
    const freshStudent: Student = {
      ...newStudent,
      sessionToken: newStudent.sessionToken || generateSessionToken(),
      totalViolations: 0,
      violationsList: [],
    };

    setStartupNotice(null);
    setProgressList(freshProgress);
    setActiveTab(examConfig?.hide_material ? 'playground' : 'curriculum');
    setCurrentChapterId(1);
    setCurrentMode('material');
    setIsViolationLogOpen(false);
    setStudent(freshStudent);

    refreshExamConfig().then((latestCfg) => {
      if (latestCfg?.hide_material) {
        setActiveTab('playground');
      }
    });

    try {
      localStorage.setItem(STORAGE_KEYS.STUDENT, JSON.stringify(freshStudent));
      localStorage.setItem(STORAGE_KEYS.SESSION_TOKEN, freshStudent.sessionToken);
      localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(freshProgress));
      touchStudentActivity();
    } catch {
      // ignore
    }

    syncStudentSession(freshStudent, freshProgress, [], 'active').catch(() => {});

    // Automatically attempt fullscreen upon entering
    await enterFullscreen();
  };

  // Handle Logout — sync final state to teacher Admin and wipe all local cache
  const handleLogout = () => {
    if (
      window.confirm(
        'Apakah Anda yakin ingin keluar? Data nilai dan hasil ulangan Anda sudah terekam untuk Guru, dan cache komputer ini akan dibersihkan untuk siswa berikutnya.'
      )
    ) {
      if (student) {
        syncStudentSession(student, progressList, violations, 'logout').catch(() => {});
      }
      exitFullscreen();
      clearStudentLocalCache();
      resetViolations();
      setStudent(null);
      setProgressList(createDefaultProgressList());
      setActiveTab('curriculum');
      setCurrentChapterId(1);
      setCurrentMode('material');
      setIsViolationLogOpen(false);
    }
  };

  // Switch active chapter
  const handleSelectChapter = (chapterId: number) => {
    const prog = progressList.find((p) => p.chapterId === chapterId);
    if (!prog?.isUnlocked) return;

    setCurrentChapterId(chapterId);
    // If student hasn't read, default to material
    setCurrentMode(prog.hasReadMaterial ? currentMode : 'material');
  };

  // Mark material read and proceed to quiz
  const handleMarkAsReadAndQuiz = () => {
    setProgressList((prev) =>
      prev.map((p) => (p.chapterId === currentChapterId ? { ...p, hasReadMaterial: true } : p))
    );
    setCurrentMode('quiz');
  };

  // Record every quiz attempt (passed or failed)
  const handleQuizAttempt = (score: number, passed: boolean) => {
    setProgressList((prev) =>
      prev.map((p) => {
        if (p.chapterId === currentChapterId) {
          return {
            ...p,
            isQuizPassed: p.isQuizPassed || passed,
            bestScore: Math.max(p.bestScore, score),
            attempts: p.attempts + 1,
            lastAttemptAt: new Date().toISOString(),
          };
        }
        if (passed && p.chapterId === currentChapterId + 1) {
          return {
            ...p,
            isUnlocked: true,
          };
        }
        return p;
      })
    );
  };

  const handleGoToNextChapter = () => {
    const nextId = currentChapterId + 1;
    const nextChapter = CURRICULUM_DATA.find((c) => c.id === nextId);
    if (nextChapter) {
      setCurrentChapterId(nextId);
      setCurrentMode('material');
    } else {
      // All chapters completed! Direct student to the Python compiler to write and run custom code
      setActiveTab('playground');
    }
  };

  const currentChapter =
    CURRICULUM_DATA.find((c) => c.id === currentChapterId) || CURRICULUM_DATA[0];
  const currentChapterProgress = progressList.find((p) => p.chapterId === currentChapterId);

  const isCourseCompleted = CURRICULUM_DATA.every((c) => {
    const prog = progressList.find((p) => p.chapterId === c.id);
    return prog?.isQuizPassed;
  });

  const completedChaptersCount = progressList.filter((p) => p.isQuizPassed).length;
  const totalChaptersCount = CURRICULUM_DATA.length;

  // Render Admin Dashboard when /admin or #admin route is active
  if (isAdminView) {
    return <AdminDashboard onBackToStudent={closeAdmin} />;
  }

  // If student is not logged in, render the login page
  if (!student) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        onOpenAdmin={openAdmin}
        sessionNotice={startupNotice}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFD] flex flex-col selection:bg-[#D1E4FF] selection:text-[#001D36]">
      
      {/* Top Header */}
      <Header
        student={student}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isFullscreen={isFullscreen}
        onToggleFullscreen={async () => {
          if (isFullscreen) {
            await exitFullscreen();
          } else {
            await enterFullscreen();
          }
        }}
        totalViolations={violations.length}
        onOpenViolationLog={() => setIsViolationLogOpen(true)}
        onLogout={handleLogout}
        isCourseCompleted={isCourseCompleted}
        completedCount={completedChaptersCount}
        totalCount={totalChaptersCount}
        hideMaterial={isPureCompilerMode}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {isPureCompilerMode ? (
          <PythonPlayground
            key={student.sessionToken}
            student={student}
            initialExamConfig={examConfig}
          />
        ) : (
          <>
            {activeTab === 'curriculum' && (
              <div className="flex flex-col lg:flex-row gap-8 items-start">
                {/* Left Chapter Stepper / Navigator */}
                <ChapterNav
                  chapters={CURRICULUM_DATA}
                  currentChapterId={currentChapterId}
                  onSelectChapter={handleSelectChapter}
                  progressList={progressList}
                  currentMode={currentMode}
                  onSetMode={setCurrentMode}
                  onOpenCompiler={() => setActiveTab('playground')}
                />

                {/* Right Main Content (Material or Quiz) */}
                <div className="flex-1 min-w-0 w-full">
                  {currentMode === 'material' ? (
                    <MaterialView
                      chapter={currentChapter}
                      hasRead={currentChapterProgress?.hasReadMaterial ?? false}
                      onMarkAsReadAndQuiz={handleMarkAsReadAndQuiz}
                    />
                  ) : (
                    <QuizView
                      key={`${student.sessionToken}-${currentChapterId}`}
                      chapter={currentChapter}
                      progress={currentChapterProgress}
                      onPassQuiz={() => {}}
                      onQuizAttempt={handleQuizAttempt}
                      onBackToMaterial={() => setCurrentMode('material')}
                      onGoToNextChapter={handleGoToNextChapter}
                      hasNextChapter={currentChapterId < CURRICULUM_DATA.length}
                    />
                  )}
                </div>
              </div>
            )}

            {activeTab === 'playground' && (
              <PythonPlayground
                key={student.sessionToken}
                student={student}
                initialExamConfig={examConfig}
              />
            )}

            {activeTab === 'certificate' && (
              <CertificateView
                student={student}
                progressList={progressList}
                totalViolations={violations.length}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="no-print py-6 border-t border-[#E1E8F2] bg-[#EFF4FA] text-center text-xs text-[#535F70]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            © {new Date().getFullYear()} SMAN 1 Batu • Mata Pelajaran Informatika
          </p>
          <p className="flex items-center gap-2 flex-wrap justify-center">
            <span>Sistem Pembelajaran Terpantau Full Screen</span>
            <span>•</span>
            <button
              onClick={() => setIsViolationLogOpen(true)}
              className="text-red-600 hover:text-red-700 hover:underline font-bold cursor-pointer"
            >
              Lihat Audit Pelanggaran ({violations.length})
            </button>
          </p>
        </div>
      </footer>

      {/* Real-time Anti-cheat Violation Modal Alert */}
      <ViolationModal
        alert={activeAlert}
        totalViolations={violations.length}
        onDismissAndFullscreen={async () => {
          dismissAlert();
          await enterFullscreen();
        }}
      />

      {/* Detailed Violation Log Drawer / Modal */}
      <ViolationLogModal
        isOpen={isViolationLogOpen}
        onClose={() => setIsViolationLogOpen(false)}
        violations={violations}
        onReset={resetViolations}
      />

    </div>
  );
}
