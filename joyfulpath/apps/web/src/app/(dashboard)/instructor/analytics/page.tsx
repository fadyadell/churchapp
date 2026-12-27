'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, PageTransition, StatCard, StaggerContainer, StaggerItem } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';
import { apiClient } from '@/lib/apiClient';

interface TopStudent {
  id: string;
  name: string;
  xp: number;
  points: number;
  streak: number;
}

const DAY_MS = 864e5;

export default function InstructorAnalyticsPage() {
  const t = useTranslations('instructorPages.analytics');
  const locale = useLocale();
  const dateLocale = locale === 'ar' ? 'ar-EG' : 'en-US';
  const nf = new Intl.NumberFormat(dateLocale);

  // The instructor's own classes (with members and their roles).
  const { data: classesData, loading: classesLoading } = useApiData<any[]>('/classes');
  // Engagement, quiz performance for the instructor's classes (last 90 days).
  const { data: overview, loading: overviewLoading } = useApiData<any>('/analytics');
  // Weekly attendance trend for the instructor's classes (last 8 weeks).
  const { data: insights, loading: insightsLoading } = useApiData<any>('/analytics/insights');

  const classes: any[] = Array.isArray(classesData) ? classesData : [];

  const [topStudents, setTopStudents] = useState<TopStudent[]>([]);
  const [avgAttendance, setAvgAttendance] = useState<number | null>(null);
  const [classStatsLoading, setClassStatsLoading] = useState(true);

  useEffect(() => {
    if (classesLoading) return;
    if (classes.length === 0) {
      setTopStudents([]);
      setAvgAttendance(null);
      setClassStatsLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setClassStatsLoading(true);
      const [boards, overviews] = await Promise.all([
        Promise.all(classes.map((c) => apiClient.get(`/gamification/leaderboard/class/${c.id}`).catch(() => []))),
        Promise.all(classes.map((c) => apiClient.get(`/analytics/class/${c.id}/overview`).catch(() => null))),
      ]);
      if (cancelled) return;

      // Only class members with the student role count (the leaderboard also lists instructors).
      const studentIds = new Set<string>();
      classes.forEach((c) => (c.members || []).forEach((m: any) => m.role === 'student' && studentIds.add(m.userId)));

      const byId = new Map<string, TopStudent>();
      boards.flat().forEach((u: any) => {
        if (!u?.id || !studentIds.has(u.id) || byId.has(u.id)) return;
        byId.set(u.id, {
          id: u.id,
          name: u.displayName || `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim(),
          xp: u.totalXp ?? 0,
          points: u.totalPoints ?? 0,
          streak: u.currentStreak ?? 0,
        });
      });
      setTopStudents([...byId.values()].sort((a, b) => b.xp - a.xp).slice(0, 5));

      const rates = overviews.filter((o: any) => o && typeof o.attendanceRate === 'number').map((o: any) => o.attendanceRate as number);
      setAvgAttendance(rates.length ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) : null);
      setClassStatsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classesLoading, classesData]);

  const quizzesWithAttempts: any[] = (overview?.quizPerformance ?? []).filter((q: any) => q.attempts > 0);
  const avgQuizScore = quizzesWithAttempts.length
    ? Math.round(quizzesWithAttempts.reduce((a, q) => a + q.averageScore, 0) / quizzesWithAttempts.length)
    : null;

  const trend: { week: string; value: number }[] = insights?.attendanceTrend ?? [];
  const firstWeekStart = Date.now() - trend.length * 7 * DAY_MS;
  const hasAttendance = trend.some((w) => w.value > 0);

  const dash = '—';
  const pct = (v: number | null) => (v === null ? dash : t('percent', { value: nf.format(v) }));

  return (
    <PageTransition className="space-y-6 max-w-6xl mx-auto">
      <h1 className="text-2xl font-extrabold text-on-surface flex items-center gap-2">
        <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>monitoring</span>
        {t('title')}
      </h1>

      <StaggerContainer className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StaggerItem>
          <StatCard
            icon="groups"
            label={t('totalStudents')}
            value={overviewLoading ? '...' : nf.format(overview?.engagementMetrics?.totalStudents ?? 0)}
            iconColor="text-primary bg-primary/10"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon="event_available" label={t('avgAttendance')} value={classStatsLoading ? '...' : pct(avgAttendance)} iconColor="text-success bg-success/10" />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon="quiz" label={t('avgQuizScore')} value={overviewLoading ? '...' : pct(avgQuizScore)} iconColor="text-secondary bg-secondary/10" />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            icon="stars"
            label={t('totalXp')}
            value={overviewLoading ? '...' : nf.format(overview?.engagementMetrics?.totalXp ?? 0)}
            iconColor="text-warning bg-warning/10"
          />
        </StaggerItem>
      </StaggerContainer>

      <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StaggerItem>
          <Card className="border border-outline-variant bg-surface-container-lowest">
            <CardContent className="p-6">
              <h2 className="text-lg font-bold text-on-surface mb-4">{t('attendanceOverTime')}</h2>
              <div className="h-64 bg-surface-container rounded-xl border border-outline-variant relative flex items-end gap-2 px-3 pt-6 pb-3">
                {insightsLoading ? (
                  <div className="absolute inset-0 flex items-center justify-center text-on-surface-variant">...</div>
                ) : !hasAttendance ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-[36px] opacity-40">bar_chart</span>
                    <p className="text-sm mt-2">{t('noAttendance')}</p>
                  </div>
                ) : (
                  trend.map((w, i) => {
                    const weekLabel = new Date(firstWeekStart + i * 7 * DAY_MS).toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' });
                    return (
                      <div key={w.week} className="flex-1 h-full flex flex-col items-center justify-end group">
                        <span className="text-[10px] font-bold text-primary mb-1 opacity-0 group-hover:opacity-100 transition-opacity">{pct(w.value)}</span>
                        <div className="w-3/4 bg-primary/60 hover:bg-primary rounded-t-sm transition-colors" style={{ height: `${Math.max(w.value, 2)}%` }} title={t('weekOf', { date: weekLabel })} />
                        <span className="text-[10px] text-on-surface-variant mt-1 whitespace-nowrap">{weekLabel}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="border border-outline-variant bg-surface-container-lowest">
            <CardContent className="p-6">
              <h2 className="text-lg font-bold text-on-surface mb-4">{t('topStudents')}</h2>
              <div className="space-y-3">
                {classStatsLoading ? (
                  <p className="text-sm text-on-surface-variant">...</p>
                ) : topStudents.length === 0 ? (
                  <p className="text-sm text-on-surface-variant text-center py-8">{t('noStudents')}</p>
                ) : (
                  topStudents.map((s, i) => (
                    <div key={s.id} className="flex justify-between items-center p-3 border border-outline-variant rounded-lg stagger-item">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-black">{nf.format(i + 1)}</div>
                        <span className="font-bold text-on-surface">{s.name}</span>
                      </div>
                      <div className="text-end">
                        <p className="text-sm font-bold text-success">{t('xpValue', { xp: nf.format(s.xp) })}</p>
                        <p className="text-xs text-on-surface-variant">
                          {t('pointsValue', { points: nf.format(s.points) })} · {t('streakValue', { count: s.streak })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </StaggerItem>
      </StaggerContainer>
    </PageTransition>
  );
}
