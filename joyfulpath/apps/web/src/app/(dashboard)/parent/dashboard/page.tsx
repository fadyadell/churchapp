'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Card } from '@/components/ui';
import { apiClient } from '@/lib/apiClient';
import { useApiData } from '@/hooks/useApiData';
import { NoChildren, useParentChildren, type ParentChild } from '@/components/parent/ChildPicker';

/** A percentage, or null when the child has no data for it yet. */
type Pct = number | null;

function clampPct(n: number) {
  return Math.round(Math.min(100, Math.max(0, n)));
}

/**
 * The child's real numbers for the three progress rings:
 * - reading: days read / days in the reading plans the child has started (GET /parent/reading)
 * - lessons: completed lessons / lessons in the child's classes (GET /parent/reports + GET /lessons/class/:id)
 * - quizzes: average quiz score (GET /parent/grades)
 */
function useChildProgress(childId: string) {
  const reading = useApiData<any>(`/parent/reading?child=${childId}`);
  const grades = useApiData<any>(`/parent/grades?child=${childId}`);
  const reports = useApiData<any>(`/parent/reports?child=${childId}`);
  const [lessonIds, setLessonIds] = useState<Set<string> | null>(null);

  const classIds: string[] = (reports.data?.profile?.classes || []).map((c: any) => c.id);
  const classKey = classIds.join(',');

  useEffect(() => {
    if (!reports.data) return;
    let cancelled = false;
    (async () => {
      const ids = new Set<string>();
      for (const classId of classKey ? classKey.split(',') : []) {
        try {
          const lessons = await apiClient.get(`/lessons/class/${classId}`);
          for (const l of Array.isArray(lessons) ? lessons : []) {
            if (!l.status || l.status === 'published') ids.add(l.id);
          }
        } catch {
          // A class we can't read just doesn't count towards the total.
        }
      }
      if (!cancelled) setLessonIds(ids);
    })();
    return () => {
      cancelled = true;
    };
  }, [reports.data, classKey]);

  let readingPct: Pct = null;
  const started = (reading.data?.plans || []).filter((p: any) => p.completedDays > 0);
  const totalDays = started.reduce((s: number, p: any) => s + (p.durationDays || 0), 0);
  if (totalDays > 0) {
    readingPct = clampPct((started.reduce((s: number, p: any) => s + p.completedDays, 0) / totalDays) * 100);
  }

  let lessonsPct: Pct = null;
  if (lessonIds && lessonIds.size > 0) {
    const done = new Set(
      (reports.data?.progress || [])
        .filter((p: any) => p.status === 'completed' && lessonIds.has(p.lessons?.id))
        .map((p: any) => p.lessons.id),
    );
    lessonsPct = clampPct((done.size / lessonIds.size) * 100);
  }

  const quizzesPct: Pct = grades.data?.summary?.quizzesTaken > 0 ? clampPct(grades.data.summary.averageScore) : null;

  const loading = reading.loading || grades.loading || reports.loading || (!!reports.data && lessonIds === null);
  return { readingPct, lessonsPct, quizzesPct, loading };
}

function ProgressRing({ value, label, hint, color, textColor }: { value: Pct; label: string; hint: string; color: string; textColor: string }) {
  const t = useTranslations('parentPages.common');
  const fraction = value === null ? 0 : value / 100;
  return (
    <div className="flex flex-col items-center text-center" title={value === null ? t('noData') : hint}>
      <div className="relative w-16 h-16">
        <svg className="w-full h-full" viewBox="0 0 100 100">
          <circle className="text-surface-variant stroke-current" cx="50" cy="50" fill="transparent" r="40" strokeWidth="8"></circle>
          {value !== null && (
            <circle className={`${color} stroke-current transition-all duration-300`} cx="50" cy="50" fill="transparent" r="40" strokeDasharray="251.2" strokeDashoffset={251.2 - 251.2 * fraction} strokeLinecap="round" strokeWidth="8" style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }}></circle>
          )}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`text-xs font-bold tracking-widest uppercase ${value === null ? 'text-outline' : textColor}`}>{value === null ? '—' : `${value}%`}</span>
        </div>
      </div>
      <span className="text-xs font-bold tracking-widest uppercase text-on-surface-variant mt-2">{label}</span>
      {value === null && <span className="text-[10px] text-outline mt-0.5">{t('noData')}</span>}
    </div>
  );
}

function ChildRow({ child }: { child: ParentChild }) {
  const t = useTranslations('parentPages.dashboard');
  const isAr = useLocale() === 'ar';
  const { readingPct, lessonsPct, quizzesPct, loading } = useChildProgress(child.id);

  const levelNum = child.level.number;
  const range = Math.max(1, child.level.maxXp - child.level.minXp);
  const xpProgress = Math.min(100, Math.max(0, ((child.totalXp - child.level.minXp) / range) * 100));
  const xpRemaining = Math.max(0, child.level.maxXp - child.totalXp);
  const levelTitle = (isAr ? child.level.titleAr : null) || child.level.title;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Child Overview Card (Span 8) */}
      <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl p-6 flex flex-col sm:flex-row items-center gap-6 relative overflow-hidden border border-outline-variant/30 shadow-[0px_4px_20px_rgba(33,79,199,0.04)]">
        <div className="relative shrink-0">
          {child.avatarUrl ? (
            <img alt={t('childPortrait', { name: child.displayName })} src={child.avatarUrl} className="w-32 h-32 rounded-full border-4 border-surface shadow-md object-cover z-10 relative" />
          ) : (
            <div className="w-32 h-32 rounded-full border-4 border-surface shadow-md bg-primary/10 flex items-center justify-center font-bold text-4xl text-primary z-10 relative">
              {child.displayName ? child.displayName[0] : '?'}
            </div>
          )}
          <div className="absolute -bottom-2 -end-2 bg-secondary-container text-on-secondary-container text-xs font-bold tracking-widest uppercase px-3 py-1 rounded-full shadow-sm z-20">
            {t('levelBadge', { level: levelNum })}
          </div>
        </div>

        <div className="flex-grow w-full">
          <div className="flex justify-between items-end mb-2">
            <div>
              <h3 className="text-2xl font-bold text-on-surface mb-1">{child.displayName}</h3>
              {levelTitle && <p className="text-base text-on-surface-variant">{levelTitle}</p>}
            </div>
            <div className="text-end">
              <span className="text-3xl font-extrabold text-primary">{child.totalXp}</span>
              <span className="text-xs font-bold tracking-widest uppercase text-on-surface-variant ms-1">{t('xpLabel')}</span>
            </div>
          </div>
          {/* XP Bar */}
          <div className="w-full h-6 bg-surface-variant rounded-full mt-4 relative overflow-hidden border-2 border-surface shadow-inner">
            <div className="absolute top-0 start-0 h-full bg-[#FFD700] rounded-full transition-all duration-1000 ease-out" style={{ width: `${xpProgress}%` }}>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent w-full h-full animate-[shimmer_3s_infinite_linear]"></div>
            </div>
          </div>
          <div className="flex justify-between mt-2 text-xs font-bold tracking-widest uppercase text-outline">
            <span>{t('currentLevel')}</span>
            <span>{t('xpToNext', { xp: xpRemaining, level: levelNum + 1 })}</span>
          </div>
        </div>
      </div>

      {/* Progress Rings (Span 4) */}
      <div className="lg:col-span-4 bg-surface-container-lowest rounded-xl p-6 border border-outline-variant/30 flex flex-col justify-center shadow-[0px_4px_20px_rgba(33,79,199,0.04)]">
        <h3 className="text-2xl font-bold text-on-surface mb-6 text-center">{t('progressOverview')}</h3>
        {loading ? (
          <div className="h-20 rounded-lg bg-surface-container animate-pulse" />
        ) : (
          <div className="flex justify-around items-start">
            <ProgressRing value={readingPct} label={t('reading')} hint={t('readingHint')} color="text-primary" textColor="text-primary" />
            <ProgressRing value={lessonsPct} label={t('lessons')} hint={t('lessonsHint')} color="text-tertiary-container" textColor="text-tertiary-container" />
            <ProgressRing value={quizzesPct} label={t('quizzes')} hint={t('quizzesHint')} color="text-secondary-container" textColor="text-secondary" />
          </div>
        )}
      </div>
    </div>
  );
}

export default function ParentDashboard() {
  const t = useTranslations('parentPages.dashboard');
  const tc = useTranslations('parentPages.common');
  const { children, loading, error } = useParentChildren();

  return (
    <div className="space-y-8 animate-[slide-up_0.4s_ease-out]">
      <header className="mb-8">
        <h1 className="text-3xl md:text-5xl font-extrabold text-primary font-display-lg-mobile md:font-display-lg">{t('title')}</h1>
        <p className="text-lg text-on-surface-variant mt-2">{t('subtitle')}</p>
      </header>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="animate-pulse h-48 bg-surface-container" />
          <Card className="animate-pulse h-48 bg-surface-container" />
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {error && <p className="text-sm text-error font-bold">{tc('loadError')}</p>}
          {!error && children.length === 0 && <NoChildren />}
          {children.map((child) => (
            <ChildRow key={child.id} child={child} />
          ))}
        </div>
      )}
    </div>
  );
}
