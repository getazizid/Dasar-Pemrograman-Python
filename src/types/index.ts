export interface Student {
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
