import { CURRICULUM_DATA } from '../data/curriculum';
import { ChapterProgress, Student } from '../types';

export const IDLE_TIMEOUT_MS = 20 * 60 * 1000; // 20 menit

export const STORAGE_KEYS = {
  STUDENT: 'pysmanaba_student',
  PROGRESS: 'pysmanaba_progress',
  VIOLATIONS: 'pysmanaba_violations',
  SAVED_CODE: 'pysmanaba_saved_code',
  SAVED_STDIN: 'pysmanaba_saved_stdin',
  LAST_ACTIVITY: 'pysmanaba_last_activity',
  SESSION_TOKEN: 'pysmanaba_session_token',
} as const;

export function generateSessionToken(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `sess_${crypto.randomUUID().replace(/-/g, '')}`;
    }
  } catch {
    // fallback below
  }
  const randA = Math.random().toString(36).slice(2, 14);
  const randB = Math.random().toString(36).slice(2, 14);
  return `sess_${Date.now().toString(36)}_${randA}${randB}`;
}

export function createDefaultProgressList(): ChapterProgress[] {
  return CURRICULUM_DATA.map((ch, idx) => ({
    chapterId: ch.id,
    hasReadMaterial: false,
    isUnlocked: idx === 0,
    isQuizPassed: false,
    bestScore: 0,
    attempts: 0,
  }));
}

export function clearStudentLocalCache(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.STUDENT);
    localStorage.removeItem(STORAGE_KEYS.PROGRESS);
    localStorage.removeItem(STORAGE_KEYS.VIOLATIONS);
    localStorage.removeItem(STORAGE_KEYS.SAVED_CODE);
    localStorage.removeItem(STORAGE_KEYS.SAVED_STDIN);
    localStorage.removeItem(STORAGE_KEYS.LAST_ACTIVITY);
    localStorage.removeItem(STORAGE_KEYS.SESSION_TOKEN);
  } catch {
    // ignore storage errors
  }
}

export function getLastActivityTimestamp(): number | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LAST_ACTIVITY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function touchStudentActivity(now: number = Date.now()): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LAST_ACTIVITY, String(now));
  } catch {
    // ignore storage errors
  }
}

export function isStudentCacheExpired(now: number = Date.now()): boolean {
  try {
    const lastTs = getLastActivityTimestamp();
    if (lastTs !== null) {
      return now - lastTs >= IDLE_TIMEOUT_MS;
    }

    const rawStudent = localStorage.getItem(STORAGE_KEYS.STUDENT);
    if (!rawStudent) return false;
    const student = JSON.parse(rawStudent) as Partial<Student>;
    if (student?.loginTime) {
      const loginTs = Date.parse(student.loginTime);
      if (Number.isFinite(loginTs)) {
        return now - loginTs >= IDLE_TIMEOUT_MS;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function sanitizeStartupCache(): { wasExpired: boolean } {
  try {
    const rawStudent = localStorage.getItem(STORAGE_KEYS.STUDENT);
    if (!rawStudent) {
      // Wipe any orphaned progress, violations, or saved code left from previous student
      clearStudentLocalCache();
      return { wasExpired: false };
    }

    if (isStudentCacheExpired()) {
      clearStudentLocalCache();
      return { wasExpired: true };
    }

    const parsed = JSON.parse(rawStudent) as Student;
    if (!parsed || !parsed.name || !parsed.className) {
      clearStudentLocalCache();
      return { wasExpired: false };
    }

    if (!parsed.sessionToken) {
      parsed.sessionToken = generateSessionToken();
      localStorage.setItem(STORAGE_KEYS.STUDENT, JSON.stringify(parsed));
    }

    localStorage.setItem(STORAGE_KEYS.SESSION_TOKEN, parsed.sessionToken);
    if (getLastActivityTimestamp() === null) {
      touchStudentActivity();
    }

    return { wasExpired: false };
  } catch {
    clearStudentLocalCache();
    return { wasExpired: false };
  }
}
