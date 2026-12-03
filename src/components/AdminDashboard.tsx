import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  AdminDashboardData,
  AdminSessionRecord,
  CodeSubmissionRecord,
} from '../types';
import { CURRICULUM_DATA } from '../data/curriculum';
import {
  adminChangePin,
  adminClearAll,
  adminDeleteSession,
  adminDeleteSessionsBulk,
  adminDeleteSubmission,
  adminDeleteSubmissionsBulk,
  adminGetDashboard,
  adminGradeSubmission,
  adminUpdateExamConfig,
  adminVerifyPin,
  isSupabaseConfigured,
} from '../services/supabaseApi';
import {
  runPythonCodeAsync,
  invokeGradioActionAsync,
  ExecutionResult,
} from '../utils/pythonRunner';
import { AppPreviewPanel } from './AppPreviewPanel';
import {
  Shield,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  RefreshCw,
  Download,
  LogOut,
  Users,
  Award,
  Code2,
  ShieldAlert,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  X,
  Play,
  Copy,
  Check,
  Settings,
  AlertTriangle,
  Clock,
  FileCode,
  Save,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface AdminDashboardProps {
  onBackToStudent: () => void;
}

const ADMIN_PIN_STORAGE_KEY = 'pysmanaba_admin_pin';

function escapeCsvField(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

function downloadCsvFile(filename: string, headers: string[], rows: unknown[][]) {
  const csvContent = [
    headers.map(escapeCsvField).join(','),
    ...rows.map((row) => row.map(escapeCsvField).join(',')),
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

interface PaginationBarProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  const pageNumbers = useMemo<(number | 'ellipsis')[]>(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | 'ellipsis')[] = [1];
    const left = Math.max(2, safePage - 1);
    const right = Math.min(totalPages - 1, safePage + 1);

    if (left > 2) pages.push('ellipsis');
    for (let p = left; p <= right; p++) pages.push(p);
    if (right < totalPages - 1) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  }, [totalPages, safePage]);

  return (
    <div className="px-4 py-3 bg-[#F8FAFD] border-t border-[#D7E3F8] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#535F70]">
      <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start">
        <span>
          Menampilkan <strong className="text-[#001D36]">{startIdx}–{endIdx}</strong> dari{' '}
          <strong className="text-[#001D36]">{totalItems}</strong> data
        </span>
        <label className="inline-flex items-center gap-1.5">
          <span>Per halaman:</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-8 px-2 rounded-lg bg-white border border-[#D7E3F8] text-xs font-semibold text-[#001D36] outline-none cursor-pointer"
          >
            {[10, 25, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex items-center gap-1 flex-wrap justify-center">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="px-3 py-1.5 rounded-full bg-white border border-[#D7E3F8] text-xs font-semibold text-[#001D36] hover:bg-[#EFF4FA] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          Sebelumnya
        </button>

        {pageNumbers.map((item, idx) =>
          item === 'ellipsis' ? (
            <span key={`e-${idx}`} className="px-2 text-slate-400 select-none">
              ...
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              className={`min-w-[32px] h-8 px-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                item === safePage
                  ? 'bg-[#0061A4] text-white shadow-xs'
                  : 'bg-white border border-[#D7E3F8] text-[#001D36] hover:bg-[#EFF4FA]'
              }`}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="px-3 py-1.5 rounded-full bg-white border border-[#D7E3F8] text-xs font-semibold text-[#001D36] hover:bg-[#EFF4FA] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          Berikutnya
        </button>
      </div>
    </div>
  );
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onBackToStudent,
}) => {
  const [adminPin, setAdminPin] = useState<string>(() => {
    try {
      return sessionStorage.getItem(ADMIN_PIN_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingInitialPin, setIsCheckingInitialPin] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [dashboard, setDashboard] = useState<AdminDashboardData>({
    sessions: [],
    submissions: [],
    examConfig: null,
  });
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<
    'submissions' | 'sessions' | 'violations' | 'settings'
  >('submissions');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('ALL');

  // Inspect & Grade Submission Modal
  const [inspectingSubmission, setInspectingSubmission] =
    useState<CodeSubmissionRecord | null>(null);
  const [gradeScoreInput, setGradeScoreInput] = useState('');
  const [gradeNotesInput, setGradeNotesInput] = useState('');
  const [isSavingGrade, setIsSavingGrade] = useState(false);
  const [adminTestStdin, setAdminTestStdin] = useState('');
  const [adminTestResult, setAdminTestResult] =
    useState<ExecutionResult | null>(null);
  const [isRunningAdminTest, setIsRunningAdminTest] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Session Detail Modal
  const [selectedSession, setSelectedSession] =
    useState<AdminSessionRecord | null>(null);

  // Violations expandable state
  const [expandedViolationId, setExpandedViolationId] = useState<string | null>(
    null
  );

  // Settings Tab states
  const [cfgTitle, setCfgTitle] = useState('Ulangan Harian Python');
  const [cfgInstructions, setCfgInstructions] = useState('');
  const [cfgActive, setCfgActive] = useState(true);
  const [cfgHideMaterial, setCfgHideMaterial] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  const [currentPinField, setCurrentPinField] = useState('');
  const [newPinField, setNewPinField] = useState('');
  const [confirmPinField, setConfirmPinField] = useState('');
  const [isChangingPin, setIsChangingPin] = useState(false);

  // Multi-select bulk delete states
  const [selectedSubmissionIds, setSelectedSubmissionIds] = useState<Set<string>>(
    () => new Set()
  );
  const [isBulkDeletingSubmissions, setIsBulkDeletingSubmissions] = useState(false);
  const [selectedSessionIds, setSelectedSessionIds] = useState<Set<string>>(
    () => new Set()
  );
  const [isBulkDeletingSessions, setIsBulkDeletingSessions] = useState(false);

  const loadDashboard = useCallback(async (pin: string) => {
    setIsLoadingData(true);
    try {
      const data = await adminGetDashboard(pin);
      const nextSessions = Array.isArray(data.sessions) ? data.sessions : [];
      const nextSubmissions = Array.isArray(data.submissions) ? data.submissions : [];
      setDashboard({
        sessions: nextSessions,
        submissions: nextSubmissions,
        examConfig: data.examConfig ?? null,
      });
      const validSubIds = new Set(nextSubmissions.map((s) => s.id));
      const validSessIds = new Set(nextSessions.map((s) => s.id));
      setSelectedSubmissionIds((prev) => new Set([...prev].filter((id) => validSubIds.has(id))));
      setSelectedSessionIds((prev) => new Set([...prev].filter((id) => validSessIds.has(id))));
      if (data.examConfig) {
        setCfgTitle(data.examConfig.exam_title || 'Ulangan Harian Python');
        setCfgInstructions(data.examConfig.exam_instructions || '');
        setCfgActive(Boolean(data.examConfig.is_exam_active));
        setCfgHideMaterial(Boolean(data.examConfig.hide_material));
      }
      setIsAuthenticated(true);
    } catch (err: any) {
      setIsAuthenticated(false);
      sessionStorage.removeItem(ADMIN_PIN_STORAGE_KEY);
      setAuthError(err?.message || 'PIN Admin tidak valid atau sesi berakhir.');
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const checkStored = async () => {
      if (!adminPin || !isSupabaseConfigured()) {
        if (active) setIsCheckingInitialPin(false);
        return;
      }
      try {
        const ok = await adminVerifyPin(adminPin);
        if (!active) return;
        if (ok) {
          await loadDashboard(adminPin);
        } else {
          sessionStorage.removeItem(ADMIN_PIN_STORAGE_KEY);
          setAdminPin('');
        }
      } catch {
        sessionStorage.removeItem(ADMIN_PIN_STORAGE_KEY);
        if (active) setAdminPin('');
      } finally {
        if (active) setIsCheckingInitialPin(false);
      }
    };
    checkStored();
    return () => {
      active = false;
    };
  }, [adminPin, loadDashboard]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!isSupabaseConfigured()) {
      setAuthError('Konfigurasi Supabase belum tersedia di environment (.env).');
      return;
    }

    if (!pinInput.trim()) {
      setAuthError('Masukkan PIN Admin terlebih dahulu.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const ok = await adminVerifyPin(pinInput.trim());
      if (!ok) {
        setAuthError('PIN Admin salah. Periksa kembali PIN guru Anda.');
        setIsLoggingIn(false);
        return;
      }
      sessionStorage.setItem(ADMIN_PIN_STORAGE_KEY, pinInput.trim());
      setAdminPin(pinInput.trim());
      await loadDashboard(pinInput.trim());
      setPinInput('');
    } catch (err: any) {
      setAuthError(err?.message || 'Gagal memverifikasi PIN Admin.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAdminLogout = () => {
    sessionStorage.removeItem(ADMIN_PIN_STORAGE_KEY);
    setAdminPin('');
    setIsAuthenticated(false);
    setDashboard({ sessions: [], submissions: [], examConfig: null });
    setActionMessage(null);
  };

  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    if (activeTab === 'submissions') {
      dashboard.submissions.forEach((c) => {
        if (c.class_name) set.add(c.class_name.trim());
      });
    } else if (activeTab === 'sessions') {
      dashboard.sessions.forEach((s) => {
        if (s.class_name) set.add(s.class_name.trim());
      });
    } else if (activeTab === 'violations') {
      dashboard.sessions
        .filter((s) => s.total_violations > 0)
        .forEach((s) => {
          if (s.class_name) set.add(s.class_name.trim());
        });
    }
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, 'id', { numeric: true })
    );
  }, [activeTab, dashboard.sessions, dashboard.submissions]);

  useEffect(() => {
    if (selectedClass !== 'ALL' && !availableClasses.includes(selectedClass)) {
      setSelectedClass('ALL');
    }
  }, [selectedClass, availableClasses]);

  const submissionCountByToken = useMemo(() => {
    const map = new Map<string, number>();
    dashboard.submissions.forEach((sub) => {
      map.set(sub.session_token, (map.get(sub.session_token) || 0) + 1);
    });
    return map;
  }, [dashboard.submissions]);

  const sessionByToken = useMemo(() => {
    const map = new Map<string, AdminSessionRecord>();
    dashboard.sessions.forEach((sess) => {
      map.set(sess.session_token, sess);
    });
    return map;
  }, [dashboard.sessions]);

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dashboard.submissions.filter((sub) => {
      if (selectedClass !== 'ALL' && sub.class_name.trim() !== selectedClass) {
        return false;
      }
      if (!q) return true;
      return (
        sub.student_name.toLowerCase().includes(q) ||
        (sub.nisn || '').toLowerCase().includes(q) ||
        sub.class_name.toLowerCase().includes(q) ||
        sub.exam_title.toLowerCase().includes(q)
      );
    });
  }, [dashboard.submissions, searchQuery, selectedClass]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dashboard.sessions.filter((sess) => {
      if (selectedClass !== 'ALL' && sess.class_name.trim() !== selectedClass) {
        return false;
      }
      if (!q) return true;
      return (
        sess.student_name.toLowerCase().includes(q) ||
        (sess.nisn || '').toLowerCase().includes(q) ||
        sess.class_name.toLowerCase().includes(q)
      );
    });
  }, [dashboard.sessions, searchQuery, selectedClass]);

  const filteredViolationSessions = useMemo(() => {
    return filteredSessions.filter((s) => s.total_violations > 0);
  }, [filteredSessions]);

  // Pagination states & sliced lists
  const [pageSize, setPageSize] = useState<number>(10);
  const [submissionsPage, setSubmissionsPage] = useState<number>(1);
  const [sessionsPage, setSessionsPage] = useState<number>(1);
  const [violationsPage, setViolationsPage] = useState<number>(1);

  useEffect(() => {
    setSubmissionsPage(1);
    setSessionsPage(1);
    setViolationsPage(1);
  }, [searchQuery, selectedClass, pageSize]);

  const submissionsTotalPages = Math.max(1, Math.ceil(filteredSubmissions.length / pageSize));
  const safeSubmissionsPage = Math.min(submissionsPage, submissionsTotalPages);
  const paginatedSubmissions = useMemo(() => {
    const start = (safeSubmissionsPage - 1) * pageSize;
    return filteredSubmissions.slice(start, start + pageSize);
  }, [filteredSubmissions, safeSubmissionsPage, pageSize]);

  const sessionsTotalPages = Math.max(1, Math.ceil(filteredSessions.length / pageSize));
  const safeSessionsPage = Math.min(sessionsPage, sessionsTotalPages);
  const paginatedSessions = useMemo(() => {
    const start = (safeSessionsPage - 1) * pageSize;
    return filteredSessions.slice(start, start + pageSize);
  }, [filteredSessions, safeSessionsPage, pageSize]);

  const violationsTotalPages = Math.max(1, Math.ceil(filteredViolationSessions.length / pageSize));
  const safeViolationsPage = Math.min(violationsPage, violationsTotalPages);
  const paginatedViolationSessions = useMemo(() => {
    const start = (safeViolationsPage - 1) * pageSize;
    return filteredViolationSessions.slice(start, start + pageSize);
  }, [filteredViolationSessions, safeViolationsPage, pageSize]);

  const kpis = useMemo(() => {
    const totalSessions = dashboard.sessions.length;
    const completedCertificates = dashboard.sessions.filter(
      (s) => s.is_course_completed
    ).length;
    const totalSubmissions = dashboard.submissions.length;
    const totalViolations = dashboard.sessions.reduce(
      (acc, s) => acc + (s.total_violations || 0),
      0
    );
    return {
      totalSessions,
      completedCertificates,
      totalSubmissions,
      totalViolations,
    };
  }, [dashboard.sessions, dashboard.submissions]);

  const openInspectModal = (sub: CodeSubmissionRecord) => {
    setInspectingSubmission(sub);
    setGradeScoreInput(
      sub.teacher_score !== null && sub.teacher_score !== undefined
        ? String(sub.teacher_score)
        : ''
    );
    setGradeNotesInput(sub.teacher_notes || '');
    setAdminTestStdin(sub.stdin_input || '');
    setAdminTestResult(null);
    setCopiedCode(false);
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectingSubmission) return;

    const trimmedScore = gradeScoreInput.trim();
    let parsedScore: number | null = null;
    if (trimmedScore !== '') {
      const n = Number(trimmedScore);
      if (!Number.isInteger(n) || n < 0 || n > 100) {
        setActionMessage({
          type: 'error',
          text: 'Nilai guru harus bilangan bulat antara 0 sampai 100.',
        });
        return;
      }
      parsedScore = n;
    }

    setIsSavingGrade(true);
    try {
      await adminGradeSubmission(
        adminPin,
        inspectingSubmission.id,
        parsedScore,
        gradeNotesInput
      );
      setActionMessage({
        type: 'success',
        text: `Nilai untuk ${inspectingSubmission.student_name} berhasil disimpan.`,
      });
      await loadDashboard(adminPin);
      setInspectingSubmission(null);
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || 'Gagal menyimpan nilai.',
      });
    } finally {
      setIsSavingGrade(false);
    }
  };

  const handleRunAdminTest = async () => {
    if (!inspectingSubmission) return;
    setIsRunningAdminTest(true);
    try {
      const lines = adminTestStdin ? adminTestStdin.split('\n') : [];
      const res = await runPythonCodeAsync(inspectingSubmission.code, {
        stdinLines: lines,
        interactive: false,
        timeoutMs: 10000,
        resetSessionState: true,
      });
      setAdminTestResult(res);
    } finally {
      setIsRunningAdminTest(false);
    }
  };

  const handleAdminStreamlitUpdate = async (
    nextWidgetValues: Record<string, any>,
    clickedButtonId?: string
  ) => {
    if (!inspectingSubmission) return;
    setIsRunningAdminTest(true);
    try {
      const lines = adminTestStdin ? adminTestStdin.split('\n') : [];
      const res = await runPythonCodeAsync(inspectingSubmission.code, {
        stdinLines: lines,
        interactive: false,
        timeoutMs: 10000,
        widgetValues: nextWidgetValues,
        clickedButtonId: clickedButtonId ?? null,
        resetSessionState: false,
      });
      setAdminTestResult(res);
    } finally {
      setIsRunningAdminTest(false);
    }
  };

  const handleAdminGradioInvoke = async (
    eventId: string,
    values: Record<string, any> | any[]
  ): Promise<{ success: boolean; error?: string }> => {
    const invokeRes = await invokeGradioActionAsync(eventId, values);
    if (invokeRes.success && invokeRes.outputs) {
      setAdminTestResult((prev) => {
        if (!prev || prev.uiApp?.type !== 'gradio') return prev;
        return {
          ...prev,
          uiApp: {
            ...prev.uiApp,
            outputValues: {
              ...(prev.uiApp.outputValues || {}),
              ...invokeRes.outputs,
            },
          },
        };
      });
    }
    return { success: invokeRes.success, error: invokeRes.error };
  };

  const handleDeleteSubmission = async (sub: CodeSubmissionRecord) => {
    if (
      !window.confirm(
        `Hapus kiriman codingan "${sub.exam_title}" milik ${sub.student_name}?`
      )
    ) {
      return;
    }
    try {
      await adminDeleteSubmission(adminPin, sub.id);
      setActionMessage({
        type: 'success',
        text: `Kiriman milik ${sub.student_name} berhasil dihapus.`,
      });
      await loadDashboard(adminPin);
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || 'Gagal menghapus kiriman.',
      });
    }
  };

  const handleDeleteSession = async (sess: AdminSessionRecord) => {
    if (
      !window.confirm(
        `Hapus data sesi siswa ${sess.student_name} (${sess.class_name})?`
      )
    ) {
      return;
    }
    try {
      await adminDeleteSession(adminPin, sess.id);
      setActionMessage({
        type: 'success',
        text: `Sesi ${sess.student_name} berhasil dihapus.`,
      });
      await loadDashboard(adminPin);
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || 'Gagal menghapus sesi.',
      });
    }
  };

  const allPageSubmissionsSelected =
    paginatedSubmissions.length > 0 &&
    paginatedSubmissions.every((s) => selectedSubmissionIds.has(s.id));

  const allFilteredSubmissionsSelected =
    filteredSubmissions.length > 0 &&
    filteredSubmissions.every((s) => selectedSubmissionIds.has(s.id));

  const toggleSubmissionSelection = (id: string) => {
    setSelectedSubmissionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const togglePageSubmissions = () => {
    setSelectedSubmissionIds((prev) => {
      const next = new Set(prev);
      if (allPageSubmissionsSelected) {
        paginatedSubmissions.forEach((s) => next.delete(s.id));
      } else {
        paginatedSubmissions.forEach((s) => next.add(s.id));
      }
      return next;
    });
  };

  const toggleAllFilteredSubmissions = () => {
    setSelectedSubmissionIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSubmissionsSelected) {
        filteredSubmissions.forEach((s) => next.delete(s.id));
      } else {
        filteredSubmissions.forEach((s) => next.add(s.id));
      }
      return next;
    });
  };

  const handleBulkDeleteSubmissions = async () => {
    const ids = Array.from(selectedSubmissionIds);
    if (ids.length === 0) return;
    if (
      !window.confirm(
        `Yakin ingin menghapus ${ids.length} kiriman codingan terpilih?`
      )
    ) {
      return;
    }
    setIsBulkDeletingSubmissions(true);
    try {
      const deletedCount = await adminDeleteSubmissionsBulk(adminPin, ids);
      setSelectedSubmissionIds(new Set());
      setActionMessage({
        type: 'success',
        text: `${deletedCount} kiriman codingan terpilih berhasil dihapus.`,
      });
      await loadDashboard(adminPin);
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || 'Gagal menghapus kiriman terpilih.',
      });
    } finally {
      setIsBulkDeletingSubmissions(false);
    }
  };

  const allPageSessionsSelected =
    paginatedSessions.length > 0 &&
    paginatedSessions.every((s) => selectedSessionIds.has(s.id));

  const allFilteredSessionsSelected =
    filteredSessions.length > 0 &&
    filteredSessions.every((s) => selectedSessionIds.has(s.id));

  const toggleSessionSelection = (id: string) => {
    setSelectedSessionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const togglePageSessions = () => {
    setSelectedSessionIds((prev) => {
      const next = new Set(prev);
      if (allPageSessionsSelected) {
        paginatedSessions.forEach((s) => next.delete(s.id));
      } else {
        paginatedSessions.forEach((s) => next.add(s.id));
      }
      return next;
    });
  };

  const toggleAllFilteredSessions = () => {
    setSelectedSessionIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSessionsSelected) {
        filteredSessions.forEach((s) => next.delete(s.id));
      } else {
        filteredSessions.forEach((s) => next.add(s.id));
      }
      return next;
    });
  };

  const handleBulkDeleteSessions = async () => {
    const ids = Array.from(selectedSessionIds);
    if (ids.length === 0) return;
    if (
      !window.confirm(
        `Yakin ingin menghapus ${ids.length} sesi siswa terpilih?`
      )
    ) {
      return;
    }
    setIsBulkDeletingSessions(true);
    try {
      const deletedCount = await adminDeleteSessionsBulk(adminPin, ids);
      setSelectedSessionIds(new Set());
      setActionMessage({
        type: 'success',
        text: `${deletedCount} sesi siswa terpilih berhasil dihapus.`,
      });
      await loadDashboard(adminPin);
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || 'Gagal menghapus sesi terpilih.',
      });
    } finally {
      setIsBulkDeletingSessions(false);
    }
  };

  const handleSaveExamConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingConfig(true);
    try {
      await adminUpdateExamConfig(
        adminPin,
        cfgTitle,
        cfgInstructions,
        cfgActive,
        cfgHideMaterial
      );
      setActionMessage({
        type: 'success',
        text: cfgHideMaterial
          ? 'Pengaturan disimpan: Mode Pure Compiler Python aktif (Materi & Kuis disembunyikan untuk siswa).'
          : 'Pengaturan Ulangan Harian berhasil diperbarui dan langsung tampil di Compiler siswa.',
      });
      await loadDashboard(adminPin);
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || 'Gagal menyimpan pengaturan ulangan.',
      });
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPinField.trim().length < 4) {
      setActionMessage({
        type: 'error',
        text: 'PIN baru minimal 4 karakter.',
      });
      return;
    }
    if (newPinField !== confirmPinField) {
      setActionMessage({
        type: 'error',
        text: 'Konfirmasi PIN baru tidak cocok.',
      });
      return;
    }

    setIsChangingPin(true);
    try {
      await adminChangePin(currentPinField, newPinField.trim());
      sessionStorage.setItem(ADMIN_PIN_STORAGE_KEY, newPinField.trim());
      setAdminPin(newPinField.trim());
      setCurrentPinField('');
      setNewPinField('');
      setConfirmPinField('');
      setActionMessage({
        type: 'success',
        text: 'PIN Admin berhasil diperbarui.',
      });
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || 'Gagal mengubah PIN Admin.',
      });
    } finally {
      setIsChangingPin(false);
    }
  };

  const handleClearData = async (target: 'submissions' | 'sessions' | 'all') => {
    const labelMap = {
      submissions: 'SELURUH hasil codingan ulangan harian',
      sessions: 'SELURUH riwayat sesi & kuis siswa',
      all: 'SELURUH data sesi siswa dan hasil codingan',
    };
    if (
      !window.confirm(
        `Yakin ingin mengosongkan ${labelMap[target]}? Data tidak akan tampil lagi di rekap.`
      )
    ) {
      return;
    }
    try {
      await adminClearAll(adminPin, target);
      setActionMessage({
        type: 'success',
        text: `Berhasil mengosongkan ${labelMap[target]}.`,
      });
      await loadDashboard(adminPin);
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || 'Gagal mengosongkan data.',
      });
    }
  };

  const handleExportSessionsCsv = () => {
    const headers = [
      'Waktu Login',
      'Nama Siswa',
      'Kelas',
      'NISN/Absen',
      'Status Sesi',
      'Bab 1',
      'Bab 2',
      'Bab 3',
      'Bab 4',
      'Bab Tuntas',
      'Rata-Rata Kuis',
      'Status Sertifikat',
      'Total Pelanggaran',
      'Jumlah Kirim Codingan',
    ];
    const rows = filteredSessions.map((s) => {
      const getScore = (chId: number) =>
        s.progress_json?.find((p) => p.chapterId === chId)?.bestScore ?? 0;
      return [
        new Date(s.login_at).toLocaleString('id-ID'),
        s.student_name,
        s.class_name,
        s.nisn || '-',
        s.end_reason,
        getScore(1),
        getScore(2),
        getScore(3),
        getScore(4),
        `${s.completed_chapters}/${s.total_chapters}`,
        s.average_score,
        s.is_course_completed ? 'LULUS' : 'BELUM',
        s.total_violations,
        submissionCountByToken.get(s.session_token) || 0,
      ];
    });
    downloadCsvFile(
      `Rekap_Siswa_Pemrograman_Python_${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows
    );
  };

  const handleExportSubmissionsCsv = () => {
    const headers = [
      'Waktu Kirim',
      'Nama Siswa',
      'Kelas',
      'NISN/Absen',
      'Judul Ulangan',
      'Status Eksekusi',
      'Total Pelanggaran',
      'Nilai Guru',
      'Catatan Guru',
      'Input Stdin',
      'Output Terminal',
      'Error Traceback',
      'Kode Python',
    ];
    const rows = filteredSubmissions.map((c) => {
      const sess = sessionByToken.get(c.session_token);
      return [
        new Date(c.submitted_at).toLocaleString('id-ID'),
        c.student_name,
        c.class_name,
        c.nisn || '-',
        c.exam_title,
        c.is_success ? 'Berhasil' : 'Error',
        sess ? sess.total_violations : '',
        c.teacher_score ?? '',
        c.teacher_notes || '',
        c.stdin_input,
        c.output_text,
        c.error_text || '',
        c.code,
      ];
    });
    downloadCsvFile(
      `Rekap_Codingan_Ulangan_Pemrograman_Python_${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows
    );
  };

  if (isCheckingInitialPin) {
    return (
      <div className="min-h-screen bg-[#F8FAFD] flex items-center justify-center p-4">
        <div className="bg-white border border-[#D7E3F8] rounded-[28px] px-8 py-6 shadow-sm flex items-center gap-3 text-sm font-semibold text-[#001D36]">
          <RefreshCw className="w-5 h-5 text-[#0061A4] animate-spin" />
          <span>Memeriksa sesi Admin Guru...</span>
        </div>
      </div>
    );
  }

  // PIN Login Gate
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F8FAFD] flex flex-col justify-center items-center p-4 relative overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#0061A4]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#3894E6]/20 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-md bg-[#EFF4FA] border border-[#D7E3F8] rounded-[32px] shadow-lg p-7 sm:p-9 relative z-10">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#0061A4] text-white shadow-md mb-3">
              <Shield className="w-7 h-7" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0061A4]">
              SMAN 1 BATU • PANEL GURU
            </p>
            <h1 className="text-2xl font-bold text-[#001D36] mt-1">
              Admin Pemrograman Python
            </h1>
            <p className="text-xs text-[#535F70] mt-1">
              Masuk menggunakan PIN Guru untuk memeriksa hasil codingan, nilai kuis, dan log pelanggaran siswa.
            </p>
          </div>

          {authError && (
            <div className="mb-5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#001D36] mb-1.5 uppercase tracking-wide">
                PIN Admin Guru
              </label>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Masukkan PIN Admin..."
                  autoFocus
                  className="w-full h-12 pl-10 pr-11 bg-white border border-[#C3C7D0] focus:border-[#0061A4] rounded-xl text-sm text-[#191C1E] outline-none transition-all"
                />
                <Lock className="w-4 h-4 text-[#535F70] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#535F70] hover:text-[#0061A4] cursor-pointer"
                >
                  {showPin ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full h-12 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white font-bold text-sm shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isLoggingIn ? 'Memverifikasi...' : 'Masuk Halaman Admin'}
            </button>

            <button
              type="button"
              onClick={onBackToStudent}
              className="w-full h-11 rounded-full bg-white hover:bg-slate-100 border border-[#D7E3F8] text-[#001D36] font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Login Siswa</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  const getSessionStatusBadge = (reason: AdminSessionRecord['end_reason']) => {
    if (reason === 'idle_timeout') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
          Auto-Clear 20m
        </span>
      );
    }
    if (reason === 'logout') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-700">
          Logout
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
        Aktif
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFD] flex flex-col">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#D7E3F8] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0061A4] text-white flex items-center justify-center shadow-sm">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-[#001D36]">
                  Admin Pemrograman Python
                </h1>
                {dashboard.examConfig?.hide_material && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    Pure Compiler
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#535F70] hidden sm:block">
                SMAN 1 Batu • Rekap Kuis, Ulangan Harian Python & Audit Pelanggaran
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <button
              onClick={() => loadDashboard(adminPin)}
              disabled={isLoadingData}
              className="px-3 py-2 rounded-full bg-[#EFF4FA] hover:bg-[#D1E4FF] text-[#0061A4] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              onClick={handleExportSessionsCsv}
              className="px-3 py-2 rounded-full bg-white hover:bg-slate-50 border border-[#D7E3F8] text-[#001D36] text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#0061A4]" />
              <span className="hidden md:inline">CSV Siswa</span>
            </button>

            <button
              onClick={handleExportSubmissionsCsv}
              className="px-3 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">CSV Codingan</span>
            </button>

            <button
              onClick={onBackToStudent}
              className="px-3 py-2 rounded-full bg-white hover:bg-slate-100 border border-[#D7E3F8] text-[#001D36] text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Halaman Siswa</span>
            </button>

            <button
              onClick={handleAdminLogout}
              title="Keluar dari Admin"
              className="px-3 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {actionMessage && (
          <div
            className={`p-4 rounded-2xl border text-xs sm:text-sm flex items-center justify-between gap-3 ${
              actionMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-red-50 border-red-300 text-red-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {actionMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{actionMessage.text}</span>
            </div>
            <button
              onClick={() => setActionMessage(null)}
              className="p-1 rounded-full hover:bg-black/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#D7E3F8] rounded-[24px] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#535F70]">
                Total Sesi Siswa
              </span>
              <Users className="w-5 h-5 text-[#0061A4]" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-[#001D36]">
              {kpis.totalSessions}
            </p>
          </div>

          <div className="bg-white border border-[#D7E3F8] rounded-[24px] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#535F70]">
                Lulus Sertifikat (4/4)
              </span>
              <Award className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700">
              {kpis.completedCertificates}
            </p>
          </div>

          <div className="bg-white border border-[#D7E3F8] rounded-[24px] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#535F70]">
                Kiriman Codingan
              </span>
              <Code2 className="w-5 h-5 text-[#0061A4]" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-[#0061A4]">
              {kpis.totalSubmissions}
            </p>
          </div>

          <div className="bg-white border border-[#D7E3F8] rounded-[24px] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#535F70]">
                Total Pelanggaran
              </span>
              <ShieldAlert className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-red-600">
              {kpis.totalViolations}
            </p>
          </div>
        </div>

        {/* Navigation Tabs & Global Filter Bar */}
        <div className="bg-[#EFF4FA] border border-[#D7E3F8] rounded-[24px] p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('submissions')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'submissions'
                  ? 'bg-[#0061A4] text-white shadow-xs'
                  : 'bg-white text-[#001D36] hover:bg-[#D1E4FF]/50'
              }`}
            >
              <Code2 className="w-4 h-4" />
              <span>Hasil Codingan Ulangan ({filteredSubmissions.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('sessions')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'sessions'
                  ? 'bg-[#0061A4] text-white shadow-xs'
                  : 'bg-white text-[#001D36] hover:bg-[#D1E4FF]/50'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Rekap Siswa & Kuis ({filteredSessions.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('violations')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'violations'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'bg-white text-red-700 hover:bg-red-50'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Audit Pelanggaran ({filteredViolationSessions.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#0061A4] text-white shadow-xs'
                  : 'bg-white text-[#001D36] hover:bg-[#D1E4FF]/50'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Pengaturan Ulangan & Admin</span>
            </button>
          </div>

          {activeTab !== 'settings' && (
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#535F70] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama siswa, kelas, NISN, atau judul ulangan..."
                  className="w-full h-10 pl-10 pr-4 rounded-xl bg-white border border-[#D7E3F8] focus:border-[#0061A4] text-xs sm:text-sm outline-none"
                />
              </div>

              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="h-10 px-3.5 rounded-xl bg-white border border-[#D7E3F8] focus:border-[#0061A4] text-xs sm:text-sm font-semibold text-[#001D36] outline-none sm:w-52"
              >
                <option value="ALL">Semua Kelas</option>
                {availableClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    Kelas {cls}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* TAB 1: HASIL CODINGAN ULANGAN */}
        {activeTab === 'submissions' && (
          <div className="bg-white border border-[#D7E3F8] rounded-[28px] overflow-hidden shadow-xs">
            {selectedSubmissionIds.size > 0 && (
              <div className="px-4 py-3 bg-[#EFF4FA] border-b border-[#D7E3F8] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                  <span className="px-3 py-1 rounded-full bg-[#0061A4] text-white font-bold">
                    {selectedSubmissionIds.size} kiriman dipilih
                  </span>
                  <button
                    type="button"
                    onClick={toggleAllFilteredSubmissions}
                    className="text-xs font-semibold text-[#0061A4] hover:underline cursor-pointer"
                  >
                    {allFilteredSubmissionsSelected
                      ? 'Batalkan Semua Pilihan'
                      : `Pilih Semua (${filteredSubmissions.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSubmissionIds(new Set())}
                    className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
                  >
                    Reset Pilihan
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleBulkDeleteSubmissions}
                  disabled={isBulkDeletingSubmissions}
                  className="px-4 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {isBulkDeletingSubmissions
                      ? 'Menghapus...'
                      : `Hapus Terpilih (${selectedSubmissionIds.size})`}
                  </span>
                </button>
              </div>
            )}

            {filteredSubmissions.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#535F70]">
                Belum ada kiriman codingan ulangan harian yang sesuai filter.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#EFF4FA] border-b border-[#D7E3F8] text-[#001D36] font-bold">
                      <tr>
                        <th className="py-3.5 pl-4 pr-2 w-10">
                          <input
                            type="checkbox"
                            checked={allPageSubmissionsSelected}
                            onChange={togglePageSubmissions}
                            title="Pilih semua baris di halaman ini"
                            className="w-4 h-4 rounded text-[#0061A4] cursor-pointer align-middle"
                          />
                        </th>
                        <th className="py-3.5 px-4">Waktu Kirim</th>
                        <th className="py-3.5 px-4">Nama Siswa</th>
                        <th className="py-3.5 px-4">Kelas</th>
                        <th className="py-3.5 px-4">NISN/Absen</th>
                        <th className="py-3.5 px-4">Judul Ulangan</th>
                        <th className="py-3.5 px-4 text-center">Status</th>
                        <th className="py-3.5 px-4 text-center">Pelanggaran</th>
                        <th className="py-3.5 px-4 text-center">Nilai Guru</th>
                        <th className="py-3.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedSubmissions.map((sub) => {
                        const isSelected = selectedSubmissionIds.has(sub.id);
                        const linkedSession = sessionByToken.get(sub.session_token);
                        const violationCount = linkedSession?.total_violations;
                        return (
                          <tr
                            key={sub.id}
                            className={
                              isSelected ? 'bg-blue-50/60 hover:bg-blue-50' : 'hover:bg-[#F8FAFD]'
                            }
                          >
                            <td className="py-3 pl-4 pr-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSubmissionSelection(sub.id)}
                                aria-label={`Pilih kiriman ${sub.student_name}`}
                                className="w-4 h-4 rounded text-[#0061A4] cursor-pointer align-middle"
                              />
                            </td>
                            <td className="py-3 px-4 text-xs text-[#535F70] whitespace-nowrap">
                              {new Date(sub.submitted_at).toLocaleString('id-ID')}
                            </td>
                            <td className="py-3 px-4 font-bold text-[#001D36]">
                              {sub.student_name}
                            </td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded-full bg-[#D1E4FF]/60 text-[#001D36] text-xs font-semibold">
                                {sub.class_name}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-xs text-[#535F70]">
                              {sub.nisn || '-'}
                            </td>
                            <td className="py-3 px-4 font-medium text-slate-800 max-w-xs truncate">
                              {sub.exam_title}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {sub.is_success ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Berhasil
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 text-xs font-bold">
                                  <XCircle className="w-3.5 h-3.5" />
                                  Error
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {violationCount === undefined ? (
                                <span className="text-xs text-slate-400">-</span>
                              ) : (
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-xs font-bold ${
                                    violationCount > 0
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-emerald-50 text-emerald-700'
                                  }`}
                                >
                                  {violationCount > 0 && <ShieldAlert className="w-3 h-3" />}
                                  {violationCount}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {sub.teacher_score !== null &&
                              sub.teacher_score !== undefined ? (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#0061A4] text-white font-mono text-xs font-bold">
                                  {sub.teacher_score}
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">
                                  Belum dinilai
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                              <button
                                onClick={() => openInspectModal(sub)}
                                className="px-3 py-1.5 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white text-xs font-bold cursor-pointer"
                              >
                                Periksa & Nilai
                              </button>
                              <button
                                onClick={() => handleDeleteSubmission(sub)}
                                title="Hapus Kiriman"
                                className="p-1.5 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer align-middle"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  currentPage={safeSubmissionsPage}
                  totalItems={filteredSubmissions.length}
                  pageSize={pageSize}
                  onPageChange={setSubmissionsPage}
                  onPageSizeChange={setPageSize}
                />
              </>
            )}
          </div>
        )}

        {/* TAB 2: REKAP SISWA & KUIS */}
        {activeTab === 'sessions' && (
          <div className="bg-white border border-[#D7E3F8] rounded-[28px] overflow-hidden shadow-xs">
            {selectedSessionIds.size > 0 && (
              <div className="px-4 py-3 bg-[#EFF4FA] border-b border-[#D7E3F8] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                  <span className="px-3 py-1 rounded-full bg-[#0061A4] text-white font-bold">
                    {selectedSessionIds.size} sesi dipilih
                  </span>
                  <button
                    type="button"
                    onClick={toggleAllFilteredSessions}
                    className="text-xs font-semibold text-[#0061A4] hover:underline cursor-pointer"
                  >
                    {allFilteredSessionsSelected
                      ? 'Batalkan Semua Pilihan'
                      : `Pilih Semua (${filteredSessions.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSessionIds(new Set())}
                    className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
                  >
                    Reset Pilihan
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleBulkDeleteSessions}
                  disabled={isBulkDeletingSessions}
                  className="px-4 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {isBulkDeletingSessions
                      ? 'Menghapus...'
                      : `Hapus Terpilih (${selectedSessionIds.size})`}
                  </span>
                </button>
              </div>
            )}

            {filteredSessions.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#535F70]">
                Belum ada data sesi siswa yang sesuai filter.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#EFF4FA] border-b border-[#D7E3F8] text-[#001D36] font-bold">
                      <tr>
                        <th className="py-3.5 pl-4 pr-2 w-10">
                          <input
                            type="checkbox"
                            checked={allPageSessionsSelected}
                            onChange={togglePageSessions}
                            title="Pilih semua baris di halaman ini"
                            className="w-4 h-4 rounded text-[#0061A4] cursor-pointer align-middle"
                          />
                        </th>
                        <th className="py-3.5 px-4">Nama Siswa</th>
                        <th className="py-3.5 px-4">Kelas</th>
                        <th className="py-3.5 px-4">Login & Status</th>
                        <th className="py-3.5 px-3 text-center">B1</th>
                        <th className="py-3.5 px-3 text-center">B2</th>
                        <th className="py-3.5 px-3 text-center">B3</th>
                        <th className="py-3.5 px-3 text-center">B4</th>
                        <th className="py-3.5 px-4 text-center">Rata-rata</th>
                        <th className="py-3.5 px-4 text-center">Sertifikat</th>
                        <th className="py-3.5 px-4 text-center">Pelanggaran</th>
                        <th className="py-3.5 px-4 text-center">Kirim Kode</th>
                        <th className="py-3.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedSessions.map((sess) => {
                        const getScore = (id: number) =>
                          sess.progress_json?.find((p) => p.chapterId === id)
                            ?.bestScore ?? 0;
                        const subCount =
                          submissionCountByToken.get(sess.session_token) || 0;
                        const isSelected = selectedSessionIds.has(sess.id);
                        return (
                          <tr
                            key={sess.id}
                            className={
                              isSelected ? 'bg-blue-50/60 hover:bg-blue-50' : 'hover:bg-[#F8FAFD]'
                            }
                          >
                            <td className="py-3 pl-4 pr-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSessionSelection(sess.id)}
                                aria-label={`Pilih sesi ${sess.student_name}`}
                                className="w-4 h-4 rounded text-[#0061A4] cursor-pointer align-middle"
                              />
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-bold text-[#001D36]">
                                {sess.student_name}
                              </p>
                              {sess.nisn && (
                                <p className="text-[11px] text-[#535F70]">
                                  NISN: {sess.nisn}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded-full bg-[#D1E4FF]/60 text-[#001D36] text-xs font-semibold">
                                {sess.class_name}
                              </span>
                            </td>
                            <td className="py-3 px-4 space-y-1">
                              <p className="text-[11px] text-[#535F70] whitespace-nowrap">
                                {new Date(sess.login_at).toLocaleString('id-ID')}
                              </p>
                              {getSessionStatusBadge(sess.end_reason)}
                            </td>
                            {[1, 2, 3, 4].map((chId) => (
                              <td
                                key={chId}
                                className="py-3 px-3 text-center font-mono text-xs font-semibold"
                              >
                                {getScore(chId)}
                              </td>
                            ))}
                            <td className="py-3 px-4 text-center font-mono font-bold text-[#0061A4]">
                              {sess.average_score}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {sess.is_course_completed ? (
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                                  Lulus
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                                  {sess.completed_chapters}/{sess.total_chapters}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`px-2.5 py-0.5 rounded-full font-mono text-xs font-bold ${
                                  sess.total_violations > 0
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {sess.total_violations}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center font-mono text-xs font-bold text-[#001D36]">
                              {subCount}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                              <button
                                onClick={() => setSelectedSession(sess)}
                                className="px-3 py-1.5 rounded-full bg-[#EFF4FA] hover:bg-[#D1E4FF] text-[#0061A4] text-xs font-bold cursor-pointer"
                              >
                                Detail
                              </button>
                              <button
                                onClick={() => handleDeleteSession(sess)}
                                title="Hapus Sesi"
                                className="p-1.5 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer align-middle"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  currentPage={safeSessionsPage}
                  totalItems={filteredSessions.length}
                  pageSize={pageSize}
                  onPageChange={setSessionsPage}
                  onPageSizeChange={setPageSize}
                />
              </>
            )}
          </div>
        )}

        {/* TAB 3: AUDIT PELANGGARAN */}
        {activeTab === 'violations' && (
          <div className="space-y-3">
            {filteredViolationSessions.length === 0 ? (
              <div className="bg-white border border-[#D7E3F8] rounded-[28px] p-12 text-center text-sm text-[#535F70]">
                Tidak ada pelanggaran disiplin siswa yang tercatat.
              </div>
            ) : (
              <>
                {paginatedViolationSessions.map((sess) => {
                  const isExpanded = expandedViolationId === sess.id;
                  return (
                    <div
                      key={sess.id}
                      className="bg-white border border-red-200 rounded-[24px] p-5 shadow-xs"
                    >
                      <div
                        onClick={() =>
                          setExpandedViolationId(isExpanded ? null : sess.id)
                        }
                        className="flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center font-mono font-extrabold">
                            {sess.total_violations}
                          </div>
                          <div>
                            <p className="font-bold text-[#001D36] text-sm sm:text-base">
                              {sess.student_name}{' '}
                              <span className="text-xs font-semibold text-[#0061A4]">
                                ({sess.class_name})
                              </span>
                            </p>
                            <p className="text-xs text-[#535F70]">
                              Login: {new Date(sess.login_at).toLocaleString('id-ID')}{' '}
                              • Status: {sess.end_reason}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs font-bold text-red-700">
                          <span>
                            {isExpanded ? 'Tutup Rincian' : 'Lihat Rincian'}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-4 pt-4 border-t border-red-100 space-y-2">
                          {(sess.violations_json || []).map((v, idx) => (
                            <div
                              key={v.id || idx}
                              className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div>
                                <span className="font-bold text-red-800 mr-2">
                                  [{v.type}]
                                </span>
                                <span className="text-red-700">{v.description}</span>
                              </div>
                              <span className="font-mono text-[11px] text-red-600 shrink-0 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {v.timestamp}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="bg-white border border-[#D7E3F8] rounded-[24px] overflow-hidden shadow-xs">
                  <PaginationBar
                    currentPage={safeViolationsPage}
                    totalItems={filteredViolationSessions.length}
                    pageSize={pageSize}
                    onPageChange={setViolationsPage}
                    onPageSizeChange={setPageSize}
                  />
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 4: PENGATURAN ULANGAN & ADMIN */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Exam Config Form */}
            <form
              onSubmit={handleSaveExamConfig}
              className="bg-white border border-[#D7E3F8] rounded-[28px] p-6 space-y-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-[#001D36]">
                    Pengaturan Mode Ulangan Harian
                  </h3>
                  <p className="text-xs text-[#535F70] mt-0.5">
                    Judul dan petunjuk ini muncul otomatis di halaman Compiler Python siswa.
                  </p>
                </div>
                {cfgHideMaterial && (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
                    Pure Compiler Aktif
                  </span>
                )}
              </div>

              <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#EFF4FA] border border-[#D7E3F8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfgActive}
                  onChange={(e) => setCfgActive(e.target.checked)}
                  className="w-4 h-4 rounded text-[#0061A4]"
                />
                <span className="text-xs sm:text-sm font-bold text-[#001D36]">
                  Aktifkan Banner Mode Ulangan Harian di Compiler Siswa
                </span>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfgHideMaterial}
                  onChange={(e) => setCfgHideMaterial(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-amber-600"
                />
                <div>
                  <span className="block text-xs sm:text-sm font-bold text-amber-950">
                    Sembunyikan Materi & Kuis (Mode Pure Compiler Python)
                  </span>
                  <span className="block text-[11px] text-amber-900/80 mt-0.5 leading-relaxed">
                    Jika aktif, menu Materi & Kuis, Rapor/Sertifikat, serta template contoh bab disembunyikan. Siswa langsung masuk ke Compiler Python saja.
                  </span>
                </div>
              </label>

              <div>
                <label className="block text-xs font-bold text-[#001D36] uppercase mb-1">
                  Judul Ulangan Default
                </label>
                <input
                  type="text"
                  value={cfgTitle}
                  onChange={(e) => setCfgTitle(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#C3C7D0] focus:border-[#0061A4] text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#001D36] uppercase mb-1">
                  Petunjuk / Soal Singkat Ulangan Harian
                </label>
                <textarea
                  rows={4}
                  value={cfgInstructions}
                  onChange={(e) => setCfgInstructions(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-[#C3C7D0] focus:border-[#0061A4] text-sm outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingConfig}
                className="px-6 py-2.5 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>
                  {isSavingConfig ? 'Menyimpan...' : 'Simpan Pengaturan Ulangan'}
                </span>
              </button>
            </form>

            {/* Change PIN & Danger Zone */}
            <div className="space-y-6">
              <form
                onSubmit={handleChangePin}
                className="bg-white border border-[#D7E3F8] rounded-[28px] p-6 space-y-4 shadow-xs"
              >
                <div>
                  <h3 className="text-lg font-bold text-[#001D36]">
                    Ubah PIN Admin Guru
                  </h3>
                  <p className="text-xs text-[#535F70] mt-0.5">
                    PIN tersimpan terenkripsi di database Supabase.
                  </p>
                </div>

                <div className="space-y-3">
                  <input
                    type="password"
                    value={currentPinField}
                    onChange={(e) => setCurrentPinField(e.target.value)}
                    placeholder="PIN Admin saat ini"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C3C7D0] focus:border-[#0061A4] text-sm outline-none"
                  />
                  <input
                    type="password"
                    value={newPinField}
                    onChange={(e) => setNewPinField(e.target.value)}
                    placeholder="PIN baru (minimal 4 karakter)"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C3C7D0] focus:border-[#0061A4] text-sm outline-none"
                  />
                  <input
                    type="password"
                    value={confirmPinField}
                    onChange={(e) => setConfirmPinField(e.target.value)}
                    placeholder="Ulangi PIN baru"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C3C7D0] focus:border-[#0061A4] text-sm outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isChangingPin}
                  className="px-6 py-2.5 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Lock className="w-4 h-4" />
                  <span>{isChangingPin ? 'Mengubah...' : 'Ubah PIN Admin'}</span>
                </button>
              </form>

              <div className="bg-red-50/70 border border-red-200 rounded-[28px] p-6 space-y-3">
                <h3 className="text-base font-bold text-red-900">
                  Bersihkan Data Rekap (Reset Kelas/Semester)
                </h3>
                <p className="text-xs text-red-800">
                  Gunakan jika ingin mengosongkan tabel rekap setelah export CSV selesai.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleClearData('submissions')}
                    className="px-4 py-2 rounded-full bg-white border border-red-300 text-red-700 hover:bg-red-100 text-xs font-bold cursor-pointer"
                  >
                    Kosongkan Codingan
                  </button>
                  <button
                    type="button"
                    onClick={() => handleClearData('sessions')}
                    className="px-4 py-2 rounded-full bg-white border border-red-300 text-red-700 hover:bg-red-100 text-xs font-bold cursor-pointer"
                  >
                    Kosongkan Sesi Siswa
                  </button>
                  <button
                    type="button"
                    onClick={() => handleClearData('all')}
                    className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Kosongkan Semua Data
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* INSPECT & GRADE SUBMISSION MODAL */}
      {inspectingSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-4xl bg-white border border-[#D7E3F8] rounded-[32px] p-6 sm:p-8 shadow-2xl my-8 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#D1E4FF] text-[#001D36] text-xs font-bold">
                    {inspectingSubmission.class_name}
                  </span>
                  <span className="text-xs text-[#535F70]">
                    {new Date(inspectingSubmission.submitted_at).toLocaleString(
                      'id-ID'
                    )}
                  </span>
                  <span className="text-xs font-mono text-[#535F70]">
                    ({inspectingSubmission.execution_time_ms} ms)
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#001D36]">
                  {inspectingSubmission.student_name}{' '}
                  {inspectingSubmission.nisn
                    ? `• ${inspectingSubmission.nisn}`
                    : ''}
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-[#0061A4]">
                  {inspectingSubmission.exam_title}
                </p>
              </div>

              <button
                onClick={() => setInspectingSubmission(null)}
                className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Code Viewer */}
            <div className="bg-[#0F172A] border border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-4 py-2.5 bg-[#1E293B] border-b border-slate-700 flex items-center justify-between">
                <span className="text-xs font-mono text-slate-200 flex items-center gap-1.5">
                  <FileCode className="w-3.5 h-3.5 text-sky-400" />
                  <span>jawaban_siswa.py</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(inspectingSubmission.code);
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCode ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedCode ? 'Tersalin' : 'Salin'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const blob = new Blob([inspectingSubmission.code], {
                        type: 'text/plain;charset=utf-8',
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      const safe = inspectingSubmission.student_name.replace(
                        /[^a-zA-Z0-9]/g,
                        '_'
                      );
                      a.download = `${safe}_${inspectingSubmission.class_name}.py`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh .py</span>
                  </button>
                </div>
              </div>
              <div className="p-4 max-h-72 overflow-auto flex font-mono text-xs sm:text-sm">
                <div className="select-none text-slate-600 pr-3 text-right border-r border-slate-800 mr-3 leading-relaxed">
                  {inspectingSubmission.code.split('\n').map((_, idx) => (
                    <div key={idx}>{idx + 1}</div>
                  ))}
                </div>
                <pre className="selectable-text text-emerald-300 whitespace-pre-wrap leading-relaxed flex-1">
                  {inspectingSubmission.code}
                </pre>
              </div>
            </div>

            {/* Stdin & Output Snapshot */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-[#F8FAFD] border border-[#D7E3F8]">
                <p className="text-xs font-bold text-[#001D36] uppercase mb-1.5">
                  Input Stdin dari Siswa
                </p>
                <pre className="selectable-text font-mono text-xs text-slate-700 whitespace-pre-wrap">
                  {inspectingSubmission.stdin_input || '(Tidak ada input stdin)'}
                </pre>
              </div>

              <div
                className={`p-4 rounded-2xl border ${
                  inspectingSubmission.is_success
                    ? 'bg-emerald-50/60 border-emerald-200'
                    : 'bg-red-50/70 border-red-200'
                }`}
              >
                <p className="text-xs font-bold uppercase mb-1.5 text-slate-800">
                  {inspectingSubmission.is_success
                    ? 'Output Terminal Siswa'
                    : 'Output & Error Siswa'}
                </p>
                <pre className="selectable-text font-mono text-xs text-slate-800 whitespace-pre-wrap">
                  {inspectingSubmission.output_text || '(Kosong)'}
                </pre>
                {inspectingSubmission.error_text && (
                  <pre className="selectable-text font-mono text-xs text-red-700 mt-2 pt-2 border-t border-red-200 whitespace-pre-wrap">
                    {inspectingSubmission.error_text}
                  </pre>
                )}
              </div>
            </div>

            {/* Violations Snapshot for Inspecting Submission */}
            {(() => {
              const linkedSess = sessionByToken.get(inspectingSubmission.session_token);
              if (!linkedSess) return null;
              const vCount = linkedSess.total_violations || 0;
              return (
                <div
                  className={`p-4 rounded-2xl border space-y-2 ${
                    vCount > 0
                      ? 'bg-red-50/70 border-red-200'
                      : 'bg-emerald-50/50 border-emerald-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold uppercase flex items-center gap-1.5 ${
                        vCount > 0 ? 'text-red-800' : 'text-emerald-800'
                      }`}
                    >
                      <ShieldAlert className="w-4 h-4" />
                      <span>Pelanggaran Disiplin Sesi Ini</span>
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-mono text-xs font-bold ${
                        vCount > 0
                          ? 'bg-red-600 text-white'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {vCount} Pelanggaran
                    </span>
                  </div>
                  {vCount > 0 && linkedSess.violations_json?.length > 0 ? (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {linkedSess.violations_json.map((v, idx) => (
                        <div
                          key={v.id || idx}
                          className="p-2 rounded-xl bg-white/80 border border-red-200 text-xs flex justify-between gap-2"
                        >
                          <span className="text-red-800">
                            <strong>[{v.type}]</strong> {v.description}
                          </span>
                          <span className="font-mono text-[11px] text-red-600 shrink-0">
                            {v.timestamp}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-emerald-800">
                      Siswa patuh Full Screen tanpa pindah tab/aplikasi.
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Admin Re-test Runner */}
            <div className="p-4 rounded-2xl bg-[#EFF4FA] border border-[#D7E3F8] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#001D36] uppercase">
                  Uji Ulang Kode Siswa (Input Test Guru)
                </p>
                <button
                  type="button"
                  onClick={handleRunAdminTest}
                  disabled={isRunningAdminTest}
                  className="px-4 py-1.5 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isRunningAdminTest ? 'Menjalankan...' : 'Jalankan Uji Ulang'}</span>
                </button>
              </div>
              <textarea
                rows={2}
                value={adminTestStdin}
                onChange={(e) => setAdminTestStdin(e.target.value)}
                placeholder="Masukkan test input stdin (satu baris per input())..."
                className="w-full p-2.5 rounded-xl bg-white border border-slate-300 font-mono text-xs outline-none"
              />
              {adminTestResult && (
                <div className="p-3 rounded-xl bg-[#0B132B] text-slate-100 font-mono text-xs whitespace-pre-wrap space-y-3">
                  {adminTestResult.uiApp && (
                    <AppPreviewPanel
                      uiApp={adminTestResult.uiApp}
                      onStreamlitUpdate={handleAdminStreamlitUpdate}
                      onGradioInvoke={handleAdminGradioInvoke}
                      isUpdating={isRunningAdminTest}
                    />
                  )}
                  {adminTestResult.rawOutput && (
                    <pre className="whitespace-pre-wrap">{adminTestResult.rawOutput}</pre>
                  )}
                  {!adminTestResult.success && adminTestResult.error && (
                    <pre className="text-red-300 whitespace-pre-wrap">{adminTestResult.error}</pre>
                  )}
                  {adminTestResult.success && !adminTestResult.rawOutput && !adminTestResult.uiApp && (
                    <span className="text-slate-400 italic">[Program selesai tanpa output]</span>
                  )}
                </div>
              )}
            </div>

            {/* Teacher Grading Form */}
            <form
              onSubmit={handleSaveGrade}
              className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3"
            >
              <h4 className="text-sm font-bold text-emerald-950">
                Penilaian Guru
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-emerald-900 uppercase mb-1">
                    Nilai (0 - 100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={gradeScoreInput}
                    onChange={(e) => setGradeScoreInput(e.target.value)}
                    placeholder="0 - 100"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-emerald-300 font-mono text-sm font-bold outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-bold text-emerald-900 uppercase mb-1">
                    Catatan / Umpan Balik Guru
                  </label>
                  <input
                    type="text"
                    value={gradeNotesInput}
                    onChange={(e) => setGradeNotesInput(e.target.value)}
                    placeholder="Contoh: Logika percabangan sudah tepat, perhatikan format output."
                    className="w-full h-10 px-3 rounded-xl bg-white border border-emerald-300 text-sm outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setInspectingSubmission(null)}
                  className="px-4 py-2 rounded-full bg-white border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={isSavingGrade}
                  className="px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingGrade ? 'Menyimpan...' : 'Simpan Nilai'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SESSION DETAIL MODAL */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-3xl bg-white border border-[#D7E3F8] rounded-[32px] p-6 sm:p-8 shadow-2xl my-8 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-[#001D36]">
                  {selectedSession.student_name} ({selectedSession.class_name})
                </h3>
                <p className="text-xs text-[#535F70] mt-0.5">
                  NISN: {selectedSession.nisn || '-'} • Login:{' '}
                  {new Date(selectedSession.login_at).toLocaleString('id-ID')} •
                  Status: {selectedSession.end_reason}
                </p>
              </div>
              <button
                onClick={() => setSelectedSession(null)}
                className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Chapter Progress Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#EFF4FA] border-b border-slate-200 font-bold text-[#001D36]">
                  <tr>
                    <th className="py-2.5 px-4">Bab</th>
                    <th className="py-2.5 px-4 text-center">Baca Materi</th>
                    <th className="py-2.5 px-4 text-center">Percobaan</th>
                    <th className="py-2.5 px-4 text-center">Nilai Terbaik</th>
                    <th className="py-2.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {CURRICULUM_DATA.map((ch) => {
                    const p = selectedSession.progress_json?.find(
                      (item) => item.chapterId === ch.id
                    );
                    return (
                      <tr key={ch.id}>
                        <td className="py-2.5 px-4 font-semibold text-slate-800">
                          {ch.title}
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          {p?.hasReadMaterial ? 'Sudah' : 'Belum'}
                        </td>
                        <td className="py-2.5 px-4 text-center font-mono">
                          {p?.attempts ?? 0}
                        </td>
                        <td className="py-2.5 px-4 text-center font-mono font-bold text-[#0061A4]">
                          {p?.bestScore ?? 0}
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          {p?.isQuizPassed ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                              Lulus
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              Belum
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Violations in this session */}
            <div>
              <h4 className="text-xs font-bold text-red-700 uppercase mb-2">
                Log Pelanggaran ({selectedSession.total_violations})
              </h4>
              {!selectedSession.violations_json?.length ? (
                <p className="text-xs text-emerald-700 bg-emerald-50 p-3 rounded-xl">
                  Tidak ada pelanggaran pada sesi ini.
                </p>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {selectedSession.violations_json.map((v, idx) => (
                    <div
                      key={v.id || idx}
                      className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs flex justify-between gap-2"
                    >
                      <span>
                        <strong>[{v.type}]</strong> {v.description}
                      </span>
                      <span className="font-mono text-red-600 shrink-0">
                        {v.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Code Submissions in this session */}
            <div>
              <h4 className="text-xs font-bold text-[#001D36] uppercase mb-2">
                Kiriman Codingan Sesi Ini
              </h4>
              {(() => {
                const sessionSubs = dashboard.submissions.filter(
                  (s) => s.session_token === selectedSession.session_token
                );
                if (sessionSubs.length === 0) {
                  return (
                    <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl">
                      Siswa belum mengirim kode ulangan pada sesi ini.
                    </p>
                  );
                }
                return (
                  <div className="space-y-2">
                    {sessionSubs.map((sub) => (
                      <div
                        key={sub.id}
                        className="p-3 rounded-xl bg-[#F8FAFD] border border-[#D7E3F8] flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#001D36]">
                            {sub.exam_title}
                          </p>
                          <p className="text-[#535F70]">
                            {new Date(sub.submitted_at).toLocaleString('id-ID')} •{' '}
                            {sub.is_success ? 'Berhasil' : 'Error'} • Nilai:{' '}
                            {sub.teacher_score ?? '-'}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedSession(null);
                            openInspectModal(sub);
                          }}
                          className="px-3 py-1.5 rounded-full bg-[#0061A4] text-white font-bold cursor-pointer"
                        >
                          Periksa Kode
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
