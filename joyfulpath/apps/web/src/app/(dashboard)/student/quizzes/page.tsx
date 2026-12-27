'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardTitle, CardDescription, Button, BadgeTag, PageTransition, HeroBanner, StaggerContainer, StaggerItem } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';
import { isSubmitted, type QuizAttempt } from './quizShared';

export default function StudentQuizzes() {
  const tNav = useTranslations('nav');
  const tQuizzes = useTranslations('quizzes');
  const t = useTranslations('studentPages.quizzes');

  const { data, loading, error } = useApiData<any[]>('/quizzes');
  const quizzes = (Array.isArray(data) ? data : []).map((q) => {
    const attempts: QuizAttempt[] = (q.attempts || []).filter(isSubmitted);
    const latest = [...attempts].sort((a, b) => (b.attemptNumber ?? 0) - (a.attemptNumber ?? 0))[0];
    const status: 'passed' | 'failed' | 'not-started' = attempts.some((a) => a.passed)
      ? 'passed'
      : attempts.length > 0
      ? 'failed'
      : 'not-started';
    const attemptsLeft = Math.max(0, (q.maxAttempts ?? 3) - (q.attempts || []).length);
    return {
      id: q.id as string,
      title: q.title as string,
      description: (q.description || '') as string,
      passingScore: q.passingScore ?? 70,
      xp: q.xpReward ?? 0,
      points: q.pointsReward ?? 0,
      questionCount: (q.questions || []).length as number,
      status,
      attemptsLeft,
      latestAttemptId: latest?.id as string | undefined,
    };
  });

  return (
    <PageTransition className="space-y-6">
      <HeroBanner
        title={tNav('quizzes')}
        subtitle={tQuizzes('description')}
        icon={
          <span className="material-symbols-outlined text-secondary text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            quiz
          </span>
        }
      />

      {error && (
        <div className="rounded-xl border border-error/40 bg-error/5 p-3 text-sm text-error font-bold">{t('loadError')}</div>
      )}

      {loading && !data ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" aria-label={t('loading')}></div>
        </div>
      ) : quizzes.length === 0 && !error ? (
        <div className="text-center py-16 bg-surface-container-lowest border border-outline-variant/60 rounded-2xl">
          <span className="material-symbols-outlined text-[48px] text-outline">quiz</span>
          <p className="text-on-surface-variant text-sm font-bold mt-2">{tQuizzes('noQuizzes')}</p>
        </div>
      ) : (
        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {quizzes.map((quiz) => {
            const canStart = quiz.questionCount > 0 && quiz.attemptsLeft > 0;
            return (
              <StaggerItem key={quiz.id}>
                <Card className="border border-outline-variant bg-surface-container-lowest shadow-card flex flex-col justify-between h-full">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex justify-between items-start gap-4">
                      <BadgeTag
                        variant={quiz.status === 'passed' ? 'success' : quiz.status === 'failed' ? 'error' : 'outline'}
                      >
                        {quiz.status === 'passed'
                          ? tQuizzes('passed')
                          : quiz.status === 'failed'
                          ? tQuizzes('failed')
                          : t('notStarted')}
                      </BadgeTag>
                      <span className="text-xs font-bold text-outline">
                        {tQuizzes('questionsCount', { count: quiz.questionCount })}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <CardTitle className="text-lg font-black text-on-surface leading-tight">{quiz.title}</CardTitle>
                      {quiz.description && (
                        <CardDescription className="text-xs md:text-sm">{quiz.description}</CardDescription>
                      )}
                    </div>

                    <div className="flex justify-between items-center text-xs font-bold pt-2 border-t border-outline-variant/40">
                      <span className="text-on-surface-variant">
                        {tQuizzes('passingScore', { score: quiz.passingScore })}
                      </span>
                      <div className="flex gap-3">
                        <span className="text-primary flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px]">insights</span>
                          {tQuizzes('xpEarned', { xp: quiz.xp })}
                        </span>
                        <span className="text-secondary flex items-center gap-1 glow-gold">
                          <span className="material-symbols-outlined text-[16px]">stars</span>
                          {tQuizzes('pointsEarned', { points: quiz.points })}
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] font-bold text-on-surface-variant">
                      {t('attemptsLeft', { count: quiz.attemptsLeft })}
                    </p>
                  </CardContent>

                  <div className="p-6 pt-0 mt-auto space-y-2">
                    {canStart ? (
                      <Link href={`/student/quizzes/${quiz.id}/take`} className="block">
                        <Button variant="primary" fullWidth size="sm">
                          {quiz.status === 'not-started' ? tQuizzes('startQuiz') : tQuizzes('retry')}
                        </Button>
                      </Link>
                    ) : (
                      <Button variant="primary" fullWidth size="sm" disabled>
                        {quiz.questionCount === 0 ? t('noQuestionsYet') : t('noAttemptsLeft')}
                      </Button>
                    )}
                    {quiz.latestAttemptId && (
                      <Link href={`/student/quizzes/${quiz.id}/results?attempt=${quiz.latestAttemptId}`} className="block">
                        <Button variant="outline" fullWidth size="sm">
                          {t('viewResult')}
                        </Button>
                      </Link>
                    )}
                  </div>
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      )}
    </PageTransition>
  );
}
