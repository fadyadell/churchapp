'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle, BadgeTag } from '@/components/ui';
import { ChildPicker, NoChildren, useParentChildren } from '@/components/parent/ChildPicker';
import { useApiData } from '@/hooks/useApiData';

const TASK_STATUS: Record<string, ['accepted' | 'pending' | 'rejected' | 'revise', 'success' | 'warning' | 'error' | 'primary']> = {
  accepted: ['accepted', 'success'],
  approved: ['accepted', 'success'],
  pending: ['pending', 'warning'],
  rejected: ['rejected', 'error'],
  revise: ['revise', 'primary'],
};

export default function GradesPage() {
  const t = useTranslations('parentPages.grades');
  const isAr = useLocale() === 'ar';
  const { children, selected, loading } = useParentChildren();
  const tc = useTranslations('parentPages.common');
  const { data, error } = useApiData<any>(selected ? `/parent/grades?child=${selected.id}` : null);
  const date = (d: string) => new Date(d).toLocaleDateString(isAr ? 'ar-EG' : 'en-US');

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <h1 className="text-2xl font-extrabold text-on-surface">{t('title')}</h1>
      {!loading && children.length === 0 && <NoChildren />}
      <ChildPicker children={children} selectedId={selected?.id} />
      {error && <p className="text-sm text-error font-bold">{tc('loadError')}</p>}

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              [t('averageQuiz'), data.summary.quizzesTaken > 0 ? `${data.summary.averageScore}%` : '—'],
              [t('quizzesPassed'), `${data.summary.quizzesPassed} / ${data.summary.quizzesTaken}`],
              [t('tasksAccepted'), `${data.summary.tasksAccepted} / ${data.summary.tasksSubmitted}`],
              [t('xp'), data.profile.totalXp],
            ].map(([label, value]) => (
              <Card key={String(label)} className="bg-surface-container-lowest border-outline-variant/50">
                <CardContent className="p-4 text-center">
                  <p className="text-xs font-bold text-on-surface-variant mb-1">{label}</p>
                  <p className="text-xl font-black text-primary">{value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="border border-outline-variant bg-surface-container-lowest">
            <CardHeader><CardTitle className="text-base">{t('quizzes')}</CardTitle></CardHeader>
            <CardContent className="pt-0 divide-y divide-outline-variant/50">
              {data.quizzes.length === 0 && <p className="py-2 text-sm text-on-surface-variant">{t('noQuizzes')}</p>}
              {data.quizzes.map((q: any) => (
                <div key={q.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-bold text-on-surface">{q.title}</p>
                    <p className="text-xs text-on-surface-variant">{date(q.completedAt)}</p>
                  </div>
                  <BadgeTag variant={q.passed ? 'success' : 'error'}>
                    {q.score}/{q.totalPossible} · {Math.round(q.percentage)}%
                  </BadgeTag>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border border-outline-variant bg-surface-container-lowest">
            <CardHeader><CardTitle className="text-base">{t('tasks')}</CardTitle></CardHeader>
            <CardContent className="pt-0 divide-y divide-outline-variant/50">
              {data.tasks.length === 0 && <p className="py-2 text-sm text-on-surface-variant">{t('noTasks')}</p>}
              {data.tasks.map((task: any) => {
                const known = TASK_STATUS[task.status];
                const variant = known ? known[1] : 'primary';
                return (
                  <div key={task.id} className="py-3 space-y-1 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-bold text-on-surface">{task.title}</p>
                      <BadgeTag variant={variant}>{known ? t(`status.${known[0]}`) : task.status}</BadgeTag>
                    </div>
                    {task.feedback && <p className="text-xs text-on-surface-variant">“{task.feedback}”</p>}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
