import React, { useState, useEffect } from 'react';
import { Student, ChapterProgress } from './types';
import { CURRICULUM_DATA } from './data/curriculum';
import { useExamSecurity } from './hooks/useExamSecurity';
import { Header } from './components/Header';
import { LoginScreen } from './components/LoginScreen';
import { ChapterNav } from './components/ChapterNav';
import { MaterialView } from './components/MaterialView';
import { QuizView } from './components/QuizView';
import { PythonPlayground } from './components/PythonPlayground';
import { CertificateView } from './components/CertificateView';
import { ViolationModal } from './components/ViolationModal';
import { ViolationLogModal } from './components/ViolationLogModal';

export default function App() {
  // Student login state
  const [student, setStudent] = useState<Student | null>(() => {
    try {
      const saved = localStorage.getItem('pysmanaba_student');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Chapter progress state
  const [progressList, setProgressList] = useState<ChapterProgress[]>(() => {
    try {
      const saved = localStorage.getItem('pysmanaba_progress');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }

    // Default: Bab 1 unlocked, others locked
    return CURRICULUM_DATA.map((ch, idx) => ({
      chapterId: ch.id,
      hasReadMaterial: false,
      isUnlocked: idx === 0, // Bab 1 is unlocked initially
      isQuizPassed: false,
      bestScore: 0,
      attempts: 0,
    }));
  });

  // Navigation states
  const [activeTab, setActiveTab] = useState<'curriculum' | 'playground' | 'certificate'>('curriculum');
  const [currentChapterId, setCurrentChapterId] = useState<number>(1);
  const [currentMode, setCurrentMode] = useState<'material' | 'quiz'>('material');
  const [isViolationLogOpen, setIsViolationLogOpen] = useState<boolean>(false);

  // Security hook (anti-cheat: fullscreen, tab-switching, app-blur)
  const {
    isFullscreen,
    violations,
    activeAlert,
    enterFullscreen,
    exitFullscreen,
    dismissAlert,
    resetViolations,
  } = useExamSecurity({
    isActive: !!student,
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
          localStorage.setItem('pysmanaba_student', JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
    },
  });

  // Sync progress to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('pysmanaba_progress', JSON.stringify(progressList));
    } catch {
      // ignore
    }
  }, [progressList]);

  // Handle Login
  const handleLogin = async (newStudent: Student) => {
    setStudent(newStudent);
    try {
      localStorage.setItem('pysmanaba_student', JSON.stringify(newStudent));
    } catch {
      // ignore
    }
    // Automatically attempt fullscreen upon entering
    await enterFullscreen();
  };

  // Handle Logout
  const handleLogout = () => {
    if (
      window.confirm(
        'Apakah Anda yakin ingin keluar dari sesi belajar? Progres nilai Anda akan tetap tersimpan.'
      )
    ) {
      exitFullscreen();
      setStudent(null);
      localStorage.removeItem('pysmanaba_student');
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

  // Pass quiz handler
  const handlePassQuiz = (score: number) => {
    setProgressList((prev) => {
      return prev.map((p) => {
        if (p.chapterId === currentChapterId) {
          return {
            ...p,
            isQuizPassed: true,
            bestScore: Math.max(p.bestScore, score),
            attempts: p.attempts + 1,
            lastAttemptAt: new Date().toISOString(),
          };
        }
        // Unlock next chapter if this was passed
        if (p.chapterId === currentChapterId + 1) {
          return {
            ...p,
            isUnlocked: true,
          };
        }
        return p;
      });
    });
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

  // If student is not logged in, render the login page
  if (!student) {
    return <LoginScreen onLogin={handleLogin} />;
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
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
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
                  chapter={currentChapter}
                  progress={currentChapterProgress}
                  onPassQuiz={handlePassQuiz}
                  onBackToMaterial={() => setCurrentMode('material')}
                  onGoToNextChapter={handleGoToNextChapter}
                  hasNextChapter={currentChapterId < CURRICULUM_DATA.length}
                />
              )}
            </div>
          </div>
        )}

        {activeTab === 'playground' && <PythonPlayground />}

        {activeTab === 'certificate' && (
          <CertificateView
            student={student}
            progressList={progressList}
            totalViolations={violations.length}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="no-print py-6 border-t border-[#E1E8F2] bg-[#EFF4FA] text-center text-xs text-[#535F70]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            © {new Date().getFullYear()} SMAN 1 Batu • Mata Pelajaran Informatika
          </p>
          <p className="flex items-center gap-2">
            <span>Sistem Pembelajaran Terpantau Full Screen</span>
            <span>•</span>
            <button
              onClick={() => setIsViolationLogOpen(true)}
              className="text-red-600 hover:text-red-700 hover:underline font-bold"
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
