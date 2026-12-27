// Shapes the quizzes API returns to a student (see apps/api/src/quizzes).

export interface QuizAnswerOption {
  id: string;
  answerText: string;
  orderIndex: number;
}

export interface QuizQuestion {
  id: string;
  questionType: 'MCQ' | 'TF' | 'SHORT' | string;
  questionText: string;
  questionImageUrl?: string | null;
  bibleReference?: string | null;
  pointsValue: number;
  orderIndex: number;
  explanation?: string | null;
  answers: QuizAnswerOption[];
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  score: number;
  totalPossible: number;
  percentage: number | string;
  passed: boolean;
  answersSnapshot: string;
  xpAwarded: number;
  pointsAwarded: number;
  attemptNumber: number;
  startedAt: string;
  completedAt: string;
}

export interface QuizDetail {
  id: string;
  title: string;
  description?: string | null;
  timeLimitSeconds?: number | null;
  maxAttempts: number;
  passingScore: number;
  xpReward: number;
  pointsReward: number;
  showAnswersAfter: boolean;
  questions: QuizQuestion[];
  attempts?: QuizAttempt[];
}

/** An attempt is created on start with an empty snapshot and filled in on submit. */
export function isSubmitted(a: QuizAttempt) {
  return !!a && a.answersSnapshot !== '{}';
}

export function sortQuestions(questions: QuizQuestion[]) {
  return [...(questions || [])]
    .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
    .map((q) => ({ ...q, answers: [...(q.answers || [])].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)) }));
}

export function percentOf(a: QuizAttempt) {
  const n = Number(a.percentage);
  return Number.isFinite(n) ? Math.round(n) : 0;
}
