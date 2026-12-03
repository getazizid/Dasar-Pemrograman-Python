import { CURRICULUM_DATA } from '../data/curriculum';
import {
  AdminDashboardData,
  ChapterProgress,
  ExamConfig,
  Student,
  StudentSubmissionSummary,
  ViolationRecord,
} from '../types';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '') || '';
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) || '';

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: SUPABASE_KEY,
    ...extra,
  };
  if (SUPABASE_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_KEY}`;
  }
  return headers;
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return data?.message || data?.hint || data?.details || `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

async function callRpc<T>(fnName: string, body: Record<string, unknown>): Promise<T> {
  if (!isSupabaseConfigured()) {
    throw new Error('Konfigurasi Supabase belum tersedia (.env).');
  }

  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const msg = await parseError(res);
    throw new Error(msg);
  }

  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

export async function fetchExamConfig(): Promise<ExamConfig | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/pysmanaba_exam_config?id=eq.1&select=*`,
      {
        method: 'GET',
        headers: buildHeaders(),
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as ExamConfig[];
    return rows?.[0] ?? null;
  } catch {
    return null;
  }
}

export async function syncStudentSession(
  student: Student,
  progressList: ChapterProgress[],
  violations: ViolationRecord[],
  endReason: 'active' | 'logout' | 'idle_timeout' = 'active'
): Promise<string | null> {
  if (!isSupabaseConfigured() || !student.sessionToken) return null;

  const totalChapters = CURRICULUM_DATA.length;
  const completedChapters = progressList.filter((p) => p.isQuizPassed).length;
  const scores = CURRICULUM_DATA.map((ch) => {
    const p = progressList.find((prog) => prog.chapterId === ch.id);
    return p?.bestScore || 0;
  });
  const averageScore = Math.round(
    scores.reduce((acc, s) => acc + s, 0) / Math.max(1, totalChapters)
  );
  const isCourseCompleted = CURRICULUM_DATA.every((ch) => {
    const p = progressList.find((prog) => prog.chapterId === ch.id);
    return p?.isQuizPassed;
  });

  return callRpc<string>('pysmanaba_sync_session', {
    p_session_token: student.sessionToken,
    p_student_name: student.name,
    p_class_name: student.className,
    p_nisn: student.nisn ?? null,
    p_login_at: student.loginTime,
    p_progress_json: progressList,
    p_completed_chapters: completedChapters,
    p_total_chapters: totalChapters,
    p_average_score: averageScore,
    p_is_course_completed: isCourseCompleted,
    p_total_violations: violations.length,
    p_violations_json: violations,
    p_end_reason: endReason,
  });
}

export interface SubmitPythonCodePayload {
  student: Student;
  examTitle: string;
  code: string;
  stdinInput: string;
  outputText: string;
  isSuccess: boolean;
  errorText?: string | null;
  executionTimeMs: number;
}

export async function submitPythonCode(
  payload: SubmitPythonCodePayload
): Promise<string> {
  return callRpc<string>('pysmanaba_submit_code', {
    p_session_token: payload.student.sessionToken,
    p_student_name: payload.student.name,
    p_class_name: payload.student.className,
    p_nisn: payload.student.nisn ?? null,
    p_exam_title: payload.examTitle,
    p_code: payload.code,
    p_stdin_input: payload.stdinInput,
    p_output_text: payload.outputText,
    p_is_success: payload.isSuccess,
    p_error_text: payload.errorText ?? null,
    p_execution_time_ms: payload.executionTimeMs,
  });
}

export async function getStudentSubmissions(
  sessionToken: string
): Promise<StudentSubmissionSummary[]> {
  if (!isSupabaseConfigured() || !sessionToken) return [];
  try {
    const data = await callRpc<StudentSubmissionSummary[]>(
      'pysmanaba_get_student_submissions',
      { p_session_token: sessionToken }
    );
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function checkStudentAlreadySubmitted(
  student: Student,
  examTitle: string
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const res = await callRpc<boolean>('pysmanaba_check_already_submitted', {
      p_session_token: student.sessionToken,
      p_student_name: student.name,
      p_class_name: student.className,
      p_exam_title: examTitle,
    });
    return Boolean(res);
  } catch {
    return false;
  }
}

export async function adminVerifyPin(pin: string): Promise<boolean> {
  return callRpc<boolean>('pysmanaba_admin_verify_pin', { p_admin_pin: pin });
}

export async function adminGetDashboard(pin: string): Promise<AdminDashboardData> {
  return callRpc<AdminDashboardData>('pysmanaba_admin_get_dashboard', {
    p_admin_pin: pin,
  });
}

export async function adminGradeSubmission(
  pin: string,
  submissionId: string,
  teacherScore: number | null,
  teacherNotes: string
): Promise<boolean> {
  return callRpc<boolean>('pysmanaba_admin_grade_submission', {
    p_admin_pin: pin,
    p_submission_id: submissionId,
    p_teacher_score: teacherScore,
    p_teacher_notes: teacherNotes,
  });
}

export async function adminDeleteSession(
  pin: string,
  sessionId: string
): Promise<boolean> {
  return callRpc<boolean>('pysmanaba_admin_delete_session', {
    p_admin_pin: pin,
    p_session_id: sessionId,
  });
}

export async function adminDeleteSubmission(
  pin: string,
  submissionId: string
): Promise<boolean> {
  return callRpc<boolean>('pysmanaba_admin_delete_submission', {
    p_admin_pin: pin,
    p_submission_id: submissionId,
  });
}

export async function adminDeleteSubmissionsBulk(
  pin: string,
  submissionIds: string[]
): Promise<number> {
  return callRpc<number>('pysmanaba_admin_delete_submissions_bulk', {
    p_admin_pin: pin,
    p_submission_ids: submissionIds,
  });
}

export async function adminDeleteSessionsBulk(
  pin: string,
  sessionIds: string[]
): Promise<number> {
  return callRpc<number>('pysmanaba_admin_delete_sessions_bulk', {
    p_admin_pin: pin,
    p_session_ids: sessionIds,
  });
}

export async function adminClearAll(
  pin: string,
  target: 'sessions' | 'submissions' | 'all'
): Promise<boolean> {
  return callRpc<boolean>('pysmanaba_admin_clear_all', {
    p_admin_pin: pin,
    p_target: target,
  });
}

export async function adminUpdateExamConfig(
  pin: string,
  examTitle: string,
  examInstructions: string,
  isExamActive: boolean,
  hideMaterial: boolean
): Promise<boolean> {
  return callRpc<boolean>('pysmanaba_admin_update_exam_config', {
    p_admin_pin: pin,
    p_exam_title: examTitle,
    p_exam_instructions: examInstructions,
    p_is_exam_active: isExamActive,
    p_hide_material: hideMaterial,
  });
}

export async function adminChangePin(
  currentPin: string,
  newPin: string
): Promise<boolean> {
  return callRpc<boolean>('pysmanaba_admin_change_pin', {
    p_current_pin: currentPin,
    p_new_pin: newPin,
  });
}
