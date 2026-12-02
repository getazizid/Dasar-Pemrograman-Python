export interface Student {
  sessionToken: string;
  name: string;
  className: string;
  nisn?: string;
  loginTime: string;
  totalViolations: number;
  violationsList: ViolationRecord[];
}

export interface ViolationRecord {
  id: string;
  timestamp: string;
  type: 'FULLSCREEN_EXIT' | 'TAB_SWITCH' | 'APP_BLUR' | 'RESTRICTED_KEY';
  description: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  codeSnippet?: string;
  options: string[];
  correctAnswer: number; // 0-indexed
  explanation: string;
}

export interface CodeExample {
  title: string;
  description: string;
  initialCode: string;
  expectedOutput?: string;
}

export interface MaterialSection {
  id: string;
  title: string;
  badge?: string;
  content: string; // Structured text or markdown
  codeExamples?: CodeExample[];
  keyTakeaways?: string[];
}

export interface Chapter {
  id: number;
  title: string;
  shortTitle: string;
  tagline: string;
  estimatedMinutes: number;
  description: string;
  sections: MaterialSection[];
  quiz: QuizQuestion[];
  passingScore: number; // e.g. 80 (4 of 5 correct)
}

export interface ChapterProgress {
  chapterId: number;
  hasReadMaterial: boolean;
  isUnlocked: boolean;
  isQuizPassed: boolean;
  bestScore: number;
  attempts: number;
  lastAttemptAt?: string;
}

export interface ExamConfig {
  id: number;
  exam_title: string;
  exam_instructions: string;
  is_exam_active: boolean;
  hide_material: boolean;
  updated_at?: string;
}

export interface AdminSessionRecord {
  id: string;
  session_token: string;
  student_name: string;
  class_name: string;
  nisn: string | null;
  login_at: string;
  last_activity_at: string;
  ended_at: string | null;
  end_reason: 'active' | 'logout' | 'idle_timeout';
  progress_json: ChapterProgress[];
  completed_chapters: number;
  total_chapters: number;
  average_score: number;
  is_course_completed: boolean;
  total_violations: number;
  violations_json: ViolationRecord[];
  created_at: string;
  updated_at: string;
}

export interface CodeSubmissionRecord {
  id: string;
  session_id: string | null;
  session_token: string;
  student_name: string;
  class_name: string;
  nisn: string | null;
  exam_title: string;
  code: string;
  stdin_input: string;
  output_text: string;
  is_success: boolean;
  error_text: string | null;
  execution_time_ms: number;
  teacher_score: number | null;
  teacher_notes: string | null;
  submitted_at: string;
}

export interface StudentSubmissionSummary {
  id: string;
  exam_title: string;
  is_success: boolean;
  submitted_at: string;
  teacher_score: number | null;
  teacher_notes: string | null;
}

export interface AdminDashboardData {
  sessions: AdminSessionRecord[];
  submissions: CodeSubmissionRecord[];
  examConfig: ExamConfig | null;
}
