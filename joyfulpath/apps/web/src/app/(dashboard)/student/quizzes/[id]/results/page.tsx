'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Card, CardContent, Button } from '@/components/ui';
import { apiClient } from '@/lib/apiClient';
import { isSubmitted, percentOf, sortQuestions, type QuizAttempt, type QuizDetail, type QuizQuestion } from '../../quizShared';

function QuizResults() {
  const params = useParams<{ id: string }>();
  const quizId = params?.id;
  const attemptParam = useSearchParams().get('attempt');
  const t = useTranslations('studentPages.quizzes');
  const tQuizzes = useTranslations('quizzes');
  const tCommon = useTranslations('common');

  const [state, setState] = useState<'loading' | 'error' | 'empty' | 'ready'>('loading');
  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);

  useEffect(() => {
    if (!quizId) return;
    let alive = true;
    (async () => {
      try {
        // The quiz list carries this student's attempts; the single quiz has the questions.
        const [list, detail] = await Promise.all([apiClient.get('/quizzes'), apiClient.get(`/quizzes/${quizId}`)]);
        if (!alive) return;
        const fromList = (Array.isArray(list) ? list : []).find((q: any) => q.id === quizId);
        const attempts: QuizAttempt[] = (fromList?.attempts || []).filter(isSubmitted);
        const chosen =
          attempts.find((a) => a.id === attemptParam) ||
          [...attempts].sort((a, b) => (b.attemptNumber ?? 0) - (a.attemptNumber ?? 0))[0];
        setQuiz(detail);
        setQuestions(sortQuestions(detail?.questions || []));
        setAttempt(chosen || null);
        setState(chosen ? 'ready' : 'empty');
      } catch {
        if (alive) setState('error');
      }
    })();
    return () => {
      alive = false;
    };
  }, [quizId, attemptParam]);

  if (state === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-on-surface-variant text-sm font-bold">
        {tCommon('loading')}
      </div>
    );
  }

  if (state !== 'ready' || !attempt || !quiz) {
    return (
      <div className="max-w-xl mx-auto text-center space-y-4 py-16">
        <span className="material-symbols-outlined text-[48px] text-outline">quiz</span>
        <p className="text-sm font-bold text-on-surface-variant">
          {state === 'error' ? t('loadResultError') : t('noResult')}
        </p>
        <Link href="/student/quizzes">
          <Button variant="outline">{tQuizzes('backToQuizzes')}</Button>
        </Link>
      </div>
    );
  }

  let submitted: { questionId: string; answer: string }[] = [];
  try {
    const parsed = JSON.parse(attempt.answersSnapshot || '[]');
    submitted = Array.isArray(parsed) ? parsed : [];
  } catch {
    submitted = [];
  }
  const answerFor = (q: QuizQuestion) => submitted.find((a) => a.questionId === q.id)?.answer;
  const pct = percentOf(attempt);

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-[slide-up_0.4s_ease-out]">
      <div className="text-center space-y-2 mb-8">
        <div
          className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4 ${attempt.passed ? 'bg-success/10 text-success' : 'bg-error/10 text-error'}`}
        >
          <span className="material-symbols-outlined text-[48px]">{attempt.passed ? 'workspace_premium' : 'sentiment_neutral'}</span>
        </div>
        <h1 className="text-3xl font-extrabold">{attempt.passed ? tQuizzes('quizCompleted') : t('notPassedTitle')}</h1>
        <p className="text-on-surface-variant">{t('resultFor', { title: quiz.title })}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-surface-container-lowest border border-outline-variant text-center">
          <CardContent className="p-6">
            <h3 className="text-sm font-bold text-on-surface-variant uppercase tracking-wider mb-2">{t('finalScore')}</h3>
            <p className={`text-4xl font-black ${attempt.passed ? 'text-success' : 'text-error'}`}>
              <span dir="ltr">{pct}%</span>
            </p>
            <p className="text-xs font-bold text-on-surface-variant mt-2">
              {attempt.passed ? tQuizzes('passed') : tQuizzes('failed')} · {tQuizzes('passingScore', { score: quiz.passingScore })}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-surface-container-lowest border border-outline-variant text-center">
          <CardContent className="p-6">
            <h3 className="text-sm font-bold text-on-surface-variant uppercase tracking-wider mb-2">{t('xpEarned')}</h3>
            <p className="text-4xl font-black text-primary">
              <span dir="ltr">+{attempt.xpAwarded ?? 0}</span>
            </p>
          </CardContent>
        </Card>

        <Card className="bg-surface-container-lowest border border-outline-variant text-center">
          <CardContent className="p-6">
            <h3 className="text-sm font-bold text-on-surface-variant uppercase tracking-wider mb-2">{t('pointsEarned')}</h3>
            <p className="text-4xl font-black text-secondary">
              <span dir="ltr">+{attempt.pointsAwarded ?? 0}</span>
            </p>
          </CardContent>
        </Card>
      </div>

      {questions.length > 0 && (
        <div className="mt-8 space-y-4">
          <h2 className="text-xl font-bold">{t('reviewAnswers')}</h2>
          {questions.map((q, idx) => {
            const given = answerFor(q);
            const givenText =
              q.questionType === 'SHORT' ? given : q.answers.find((a) => a.id === given)?.answerText;
            return (
              <Card key={q.id} className="border border-outline-variant bg-surface-container-lowest">
                <CardContent className="p-4 flex gap-4">
                  <span className="material-symbols-outlined text-primary mt-1">
                    {givenText ? 'task_alt' : 'help'}
                  </span>
                  <div className="space-y-1 min-w-0">
                    <p className="font-bold">
                      {idx + 1}. {q.questionText}
                    </p>
                    <p className="text-sm text-on-surface-variant">
                      {givenText ? t('yourAnswer', { answer: givenText }) : t('notAnswered')}
                    </p>
                    {q.questionType === 'SHORT' && (
                      <p className="text-xs font-bold text-orange-700 bg-orange-100 p-2 rounded inline-block">
                        {t('shortNotScored')}
                      </p>
                    )}
                    {quiz.showAnswersAfter && q.explanation && (
                      <div className="text-xs bg-surface-container p-2 rounded text-on-surface italic">
                        {t('explanation', { text: q.explanation })}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <div className="flex justify-center pt-8">
        <Link href="/student/quizzes">
          <Button variant="primary" className="px-8">
            {tQuizzes('backToQuizzes')}
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default function QuizResultsPage() {
  return (
    <Suspense fallback={null}>
      <QuizResults />
    </Suspense>
  );
}
