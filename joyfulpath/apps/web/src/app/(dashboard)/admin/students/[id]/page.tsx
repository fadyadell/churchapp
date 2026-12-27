'use client';

import { use } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';
import { useTranslations } from 'next-intl';

const STATUSES = ['present', 'late', 'absent', 'excused'];

export default function StudentProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations('adminPages.studentProfile');
  const tAtt = useTranslations('attendance');
  const att = useApiData<any>(`/parent/attendance?child=${encodeURIComponent(id)}`);
  const rep = useApiData<any>(`/parent/reports?child=${encodeURIComponent(id)}`);

  const profile = att.data?.profile;
  const summary = att.data?.summary;
  const error = att.error || rep.error;

  if (att.loading && !profile) {
    return <div className="p-8 text-center text-on-surface-variant font-bold">{t('loading')}</div>;
  }
  if (error || !profile) {
    return <div className="p-8 text-center text-error font-bold">{error || t('notFound')}</div>;
  }

  const parents = [profile.family?.father, profile.family?.mother].filter(Boolean);
  const progress: any[] = rep.data?.progress ?? [];
  const quizzes: any[] = rep.data?.quizzes ?? [];
  const recent: any[] = (att.data?.attendance ?? []).slice(0, 10);

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/students" className="w-8 h-8 flex items-center justify-center rounded-full bg-surface-container hover:bg-surface-container-highest transition-colors">
          <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
        </Link>
        <h1 className="text-2xl font-extrabold tracking-tight text-on-surface">{t('title')}</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-1 border-secondary/20 shadow-sm bg-surface-container-lowest">
          <CardContent className="p-6 flex flex-col items-center text-center space-y-4">
            <div className="w-24 h-24 rounded-full bg-primary/10 text-primary flex items-center justify-center text-4xl font-bold border-4 border-primary/20">
              {(profile.displayName || '?').charAt(0)}
            </div>
            <div>
              <h2 className="text-xl font-black">{profile.displayName}</h2>
              <p className="text-sm text-on-surface-variant">@{profile.username}</p>
              {profile.classes?.map((c: any) => (
                <span key={c.id} className="inline-block mt-2 mx-1 px-3 py-1 bg-surface-container-highest rounded-full text-xs font-bold text-on-surface-variant">
                  {c.name}
                </span>
              ))}
            </div>
            <div className="w-full pt-4 border-t border-outline-variant/30 space-y-3 text-sm">
              {parents.length === 0 && <p className="text-on-surface-variant">{t('noParent')}</p>}
              {parents.map((p: any) => (
                <div key={p.id} className="flex justify-between gap-2">
                  <span className="font-bold">{p.displayName}</span>
                  {p.phone ? (
                    <a href={`tel:${p.phone}`} className="font-bold text-primary" dir="ltr">{p.phone}</a>
                  ) : (
                    <span className="text-on-surface-variant">—</span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="col-span-1 md:col-span-2 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <Card className="bg-surface-container-lowest border-outline-variant/50">
              <CardContent className="p-4 text-center">
                <p className="text-xs font-bold text-on-surface-variant mb-1">{t('attendance')}</p>
                <p className="text-2xl font-black text-green-600">{summary?.attendanceRate ?? 0}%</p>
              </CardContent>
            </Card>
            <Card className="bg-surface-container-lowest border-outline-variant/50">
              <CardContent className="p-4 text-center">
                <p className="text-xs font-bold text-on-surface-variant mb-1">XP</p>
                <p className="text-2xl font-black text-primary">{profile.totalXp}</p>
              </CardContent>
            </Card>
            <Card className="bg-surface-container-lowest border-outline-variant/50">
              <CardContent className="p-4 text-center">
                <p className="text-xs font-bold text-on-surface-variant mb-1">{t('points')}</p>
                <p className="text-2xl font-black text-secondary">{profile.totalPoints}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="border-secondary/20 shadow-sm bg-surface-container-lowest">
            <CardHeader><CardTitle className="text-base">{t('recentAttendance')}</CardTitle></CardHeader>
            <CardContent className="pt-0 space-y-2 text-sm">
              {recent.length === 0 && <p className="text-on-surface-variant">{t('noAttendance')}</p>}
              {recent.map((r) => (
                <div key={r.id} className="flex justify-between">
                  <span dir="ltr">{r.date}</span>
                  <span className="font-bold">{STATUSES.includes(r.status) ? tAtt(r.status) : r.status}{r.className ? ` · ${r.className}` : ''}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-secondary/20 shadow-sm bg-surface-container-lowest">
              <CardHeader><CardTitle className="text-base">{t('lessons')}</CardTitle></CardHeader>
              <CardContent className="pt-0 space-y-2 text-sm">
                {progress.length === 0 && <p className="text-on-surface-variant">{t('noLessons')}</p>}
                {progress.slice(0, 8).map((p) => (
                  <div key={p.id} className="flex justify-between gap-2">
                    <span className="truncate">{p.lessons.title}</span>
                    <span className="font-bold">{p.progress_pct}%</span>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card className="border-secondary/20 shadow-sm bg-surface-container-lowest">
              <CardHeader><CardTitle className="text-base">{t('quizzes')}</CardTitle></CardHeader>
              <CardContent className="pt-0 space-y-2 text-sm">
                {quizzes.length === 0 && <p className="text-on-surface-variant">{t('noQuizzes')}</p>}
                {quizzes.slice(0, 8).map((q) => (
                  <div key={q.id} className="flex justify-between gap-2">
                    <span className="truncate">{q.quizzes.title}</span>
                    <span className={`font-bold ${q.passed ? 'text-green-600' : 'text-error'}`}>{Math.round(q.percentage)}%</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
