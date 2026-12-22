'use client';

import { useLocale } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle, BadgeTag } from '@/components/ui';
import { ChildPicker, NoChildren, useParentChildren } from '@/components/parent/ChildPicker';
import { useApiData } from '@/hooks/useApiData';

const TASK_STATUS: Record<string, [string, string, 'success' | 'warning' | 'error' | 'primary']> = {
  accepted: ['Accepted', 'مقبول', 'success'],
  approved: ['Accepted', 'مقبول', 'success'],
  pending: ['Waiting for review', 'قيد المراجعة', 'warning'],
  rejected: ['Not accepted', 'غير مقبول', 'error'],
  revise: ['Needs changes', 'يحتاج تعديل', 'primary'],
};

export default function GradesPage() {
  const isAr = useLocale() === 'ar';
  const { children, selected, loading } = useParentChildren();
  const { data, error } = useApiData<any>(selected ? `/parent/grades?child=${selected.id}` : null);
  const date = (d: string) => new Date(d).toLocaleDateString(isAr ? 'ar-EG' : 'en-GB');

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <h1 className="text-2xl font-extrabold text-on-surface">{isAr ? 'الدرجات' : 'Grades'}</h1>
      {!loading && children.length === 0 && <NoChildren />}
      <ChildPicker children={children} selectedId={selected?.id} />
      {error && <p className="text-sm text-error font-bold">{error}</p>}

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              [isAr ? 'متوسط الاختبارات' : 'Average quiz score', `${data.summary.averageScore}%`],
              [isAr ? 'اختبارات ناجحة' : 'Quizzes passed', `${data.summary.quizzesPassed} / ${data.summary.quizzesTaken}`],
              [isAr ? 'مهام مقبولة' : 'Tasks accepted', `${data.summary.tasksAccepted} / ${data.summary.tasksSubmitted}`],
              ['XP', data.profile.totalXp],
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
            <CardHeader><CardTitle className="text-base">{isAr ? 'الاختبارات' : 'Quizzes'}</CardTitle></CardHeader>
            <CardContent className="pt-0 divide-y divide-outline-variant/50">
              {data.quizzes.length === 0 && <p className="py-2 text-sm text-on-surface-variant">{isAr ? 'لا توجد اختبارات بعد' : 'No quizzes yet'}</p>}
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
            <CardHeader><CardTitle className="text-base">{isAr ? 'المهام' : 'Tasks'}</CardTitle></CardHeader>
            <CardContent className="pt-0 divide-y divide-outline-variant/50">
              {data.tasks.length === 0 && <p className="py-2 text-sm text-on-surface-variant">{isAr ? 'لا توجد مهام بعد' : 'No tasks yet'}</p>}
              {data.tasks.map((t: any) => {
                const [en, ar, variant] = TASK_STATUS[t.status] || [t.status, t.status, 'primary'];
                return (
                  <div key={t.id} className="py-3 space-y-1 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-bold text-on-surface">{t.title}</p>
                      <BadgeTag variant={variant}>{isAr ? ar : en}</BadgeTag>
                    </div>
                    {t.feedback && <p className="text-xs text-on-surface-variant">“{t.feedback}”</p>}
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
