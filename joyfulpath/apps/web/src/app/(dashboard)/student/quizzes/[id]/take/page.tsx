'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Card, CardContent, Button } from '@/components/ui';
import { apiClient } from '@/lib/apiClient';
import { useNotificationStore } from '@/stores/notifications.store';
import { sortQuestions, type QuizDetail, type QuizQuestion } from '../../quizShared';

type Phase = 'loading' | 'error' | 'intro' | 'taking' | 'submitting';

export default function TakeQuizPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const quizId = params?.id;
  const t = useTranslations('studentPages.quizzes');
  const tQuizzes = useTranslations('quizzes');
  const tCommon = useTranslations('common');
  const addToast = useNotificationStore((s) => s.addToast);

  const [phase, setPhase] = useState<Phase>('loading');
  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const submittedRef = useRef(false);

  // Load the quiz, and the student's attempts from the quiz list (the single-quiz endpoint has none).
  useEffect(() => {
    if (!quizId) return;
    let alive = true;
    (async () => {
      try {
        const [detail, list] = await Promise.all([
          apiClient.get(`/quizzes/${quizId}`),
          apiClient.get('/quizzes').catch(() => []),
        ]);
        if (!alive) return;
        const fromList = (Array.isArray(list) ? list : []).find((q: any) => q.id === quizId);
        setQuiz(detail);
        setQuestions(sortQuestions(detail?.questions || []));
        setAttemptsUsed((fromList?.attempts || []).length);
        setPhase('intro');
      } catch {
        if (alive) setPhase('error');
      }
    })();
    return () => {
      alive = false;
    };
  }, [quizId]);

  const submit = useCallback(async () => {
    if (!attemptId || submittedRef.current) return;
    submittedRef.current = true;
    setPhase('submitting');
    const payload = questions
      .map((q) => ({ questionId: q.id, answer: (answers[q.id] || '').trim() }))
      .filter((a) => a.answer);
    try {
      await apiClient.post(`/quizzes/attempts/${attemptId}/submit`, { answers: payload });
      router.push(`/student/quizzes/${quizId}/results?attempt=${attemptId}`);
    } catch (e: any) {
      submittedRef.current = false;
      setPhase('taking');
      addToast(e?.message || t('submitError'), 'error');
    }
  }, [attemptId, answers, questions, quizId, router, addToast, t]);

  // Count down when the quiz has a time limit, and hand it in when time runs out.
  useEffect(() => {
    if (phase !== 'taking' || timeLeft === null) return;
    if (timeLeft <= 0) {
      submit();
      return;
    }
    const timer = setTimeout(() => setTimeLeft((s) => (s === null ? s : s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [phase, timeLeft, submit]);

  const start = async () => {
    if (!quizId) return;
    try {
      const attempt = await apiClient.post(`/quizzes/${quizId}/start`);
      setAttemptId(attempt.id);
      setAttemptsUsed((n) => n + 1);
      setCurrent(0);
      setAnswers({});
      setTimeLeft(quiz?.timeLimitSeconds ? quiz.timeLimitSeconds : null);
      setPhase('taking');
    } catch (e: any) {
      addToast(e?.message || t('startError'), 'error');
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (phase === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-on-surface-variant text-sm font-bold">
        {tCommon('loading')}
      </div>
    );
  }

  if (phase === 'error' || !quiz) {
    return (
      <div className="max-w-xl mx-auto text-center space-y-4 py-16">
        <span className="material-symbols-outlined text-[48px] text-error">error</span>
        <p className="text-sm font-bold text-on-surface-variant">{t('loadQuizError')}</p>
        <Link href="/student/quizzes">
          <Button variant="outline">{tQuizzes('backToQuizzes')}</Button>
        </Link>
      </div>
    );
  }

  const attemptsLeft = Math.max(0, (quiz.maxAttempts ?? 3) - attemptsUsed);

  if (phase === 'intro') {
    const canStart = questions.length > 0 && attemptsLeft > 0;
    return (
      <div className="space-y-6 max-w-2xl mx-auto animate-[slide-up_0.4s_ease-out]">
        <Card className="border border-outline-variant bg-surface-container-lowest">
          <CardContent className="p-8 space-y-6 text-center">
            <div className="w-20 h-20 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[40px]">quiz</span>
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-extrabold text-on-surface">{quiz.title}</h1>
              {quiz.description && <p className="text-sm text-on-surface-variant">{quiz.description}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm font-bold text-on-surface-variant">
              <div className="bg-surface-container rounded-xl p-3">{tQuizzes('questionsCount', { count: questions.length })}</div>
              <div className="bg-surface-container rounded-xl p-3">{tQuizzes('passingScore', { score: quiz.passingScore })}</div>
              <div className="bg-surface-container rounded-xl p-3">
                {quiz.timeLimitSeconds
                  ? t('timeLimit', { minutes: Math.ceil(quiz.timeLimitSeconds / 60) })
                  : t('noTimeLimit')}
              </div>
              <div className="bg-surface-container rounded-xl p-3">{t('attemptsLeft', { count: attemptsLeft })}</div>
            </div>
            <p className="text-xs font-bold text-secondary">
              {t('rewardUpTo', { xp: quiz.xpReward, points: quiz.pointsReward })}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/student/quizzes">
                <Button variant="outline">{tQuizzes('backToQuizzes')}</Button>
              </Link>
              <Button variant="primary" onClick={start} disabled={!canStart}>
                {questions.length === 0 ? t('noQuestionsYet') : attemptsLeft === 0 ? t('noAttemptsLeft') : tQuizzes('startQuiz')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const q = questions[current];
  const isLast = current === questions.length - 1;
  const answered = questions.filter((x) => (answers[x.id] || '').trim()).length;

  return (
    <div className="space-y-6 max-w-3xl mx-auto animate-[slide-up_0.4s_ease-out]">
      <div className="flex justify-between items-center gap-4 bg-surface-container-lowest p-4 rounded-xl border border-outline-variant shadow-sm sticky top-4 z-10">
        <h1 className="font-extrabold text-lg truncate">{quiz.title}</h1>
        {timeLeft !== null && (
          <div
            className={`flex items-center gap-2 font-bold px-3 py-1.5 rounded-lg shrink-0 ${timeLeft < 60 ? 'bg-error/10 text-error animate-pulse' : 'bg-surface-container'}`}
            aria-label={t('timeRemaining')}
          >
            <span className="material-symbols-outlined text-[18px]">timer</span>
            <span dir="ltr">{formatTime(Math.max(0, timeLeft))}</span>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        {questions.map((x, idx) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setCurrent(idx)}
            aria-label={t('questionOf', { current: idx + 1, total: questions.length })}
            className={`flex-1 h-2 rounded-full ${idx === current ? 'bg-primary' : (answers[x.id] || '').trim() ? 'bg-primary/50' : 'bg-surface-container-high'}`}
          />
        ))}
      </div>

      <Card className="border border-outline-variant bg-surface-container-lowest min-h-[300px]">
        <CardContent className="p-8 space-y-6">
          <div className="text-sm font-bold text-primary uppercase tracking-wider">
            {t('questionOf', { current: current + 1, total: questions.length })}
          </div>
          <h2 className="text-xl font-bold">{q.questionText}</h2>
          {q.bibleReference && <p className="text-xs font-bold text-on-surface-variant">{q.bibleReference}</p>}
          {q.questionImageUrl && (
            <img src={q.questionImageUrl} alt="" className="max-h-64 rounded-xl border border-outline-variant" />
          )}

          {q.questionType !== 'SHORT' ? (
            <div className="space-y-3 pt-4">
              {q.answers.map((opt) => {
                const checked = answers[q.id] === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`block p-4 border rounded-xl cursor-pointer transition ${checked ? 'border-primary bg-primary/10' : 'border-outline-variant hover:bg-primary/5 hover:border-primary'}`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        className="w-5 h-5 accent-primary"
                        checked={checked}
                        onChange={() => setAnswers((a) => ({ ...a, [q.id]: opt.id }))}
                      />
                      <span className="font-medium text-on-surface">{opt.answerText}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          ) : (
            <div className="pt-4">
              <textarea
                rows={6}
                value={answers[q.id] || ''}
                onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                className="w-full p-4 border border-outline-variant rounded-xl bg-surface-container-lowest focus:border-primary"
                placeholder={t('shortAnswerPlaceholder')}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-between items-center gap-3">
        <Button variant="outline" onClick={() => setCurrent((p) => Math.max(0, p - 1))} disabled={current === 0 || phase === 'submitting'}>
          {t('previous')}
        </Button>
        <span className="text-xs font-bold text-on-surface-variant">
          {t('answeredCount', { answered, total: questions.length })}
        </span>
        {isLast ? (
          <Button variant="primary" className="px-8" onClick={submit} disabled={phase === 'submitting'}>
            {phase === 'submitting' ? t('submitting') : tQuizzes('submitQuiz')}
          </Button>
        ) : (
          <Button variant="primary" onClick={() => setCurrent((p) => Math.min(questions.length - 1, p + 1))}>
            {tQuizzes('nextQuestion')}
          </Button>
        )}
      </div>
    </div>
  );
}
