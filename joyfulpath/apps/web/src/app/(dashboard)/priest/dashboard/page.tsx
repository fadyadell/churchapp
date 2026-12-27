'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useUser } from '@/hooks/useUser';
import { useApiData } from '@/hooks/useApiData';
import { PageTransition } from '@/components/ui';

interface EventItem {
  id: string;
  title: string;
  date: string;
  time?: string;
  location?: string;
}

const DAY_MS = 864e5;

export default function PriestDashboard() {
  const t = useTranslations('priestPages.dashboard');
  const locale = useLocale();
  const dateLocale = locale === 'ar' ? 'ar-EG' : 'en-US';
  const nf = new Intl.NumberFormat(dateLocale);
  const { profile } = useUser();

  const { data, loading } = useApiData<any>('/analytics/dashboard');
  const { data: insights, loading: insightsLoading } = useApiData<any>('/analytics/insights');
  const { data: eventsData, loading: eventsLoading } = useApiData<EventItem[]>('/events');

  // Only future events, soonest first, up to 3.
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const upcomingEvents = (Array.isArray(eventsData) ? eventsData : [])
    .filter((e) => new Date(e.date).getTime() >= startOfToday.getTime())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3);

  // Attendance rate per week for the last 8 weeks (oldest first), from /analytics/insights.
  const trend: { week: string; value: number }[] = insights?.attendanceTrend ?? [];
  const firstWeekStart = Date.now() - trend.length * 7 * DAY_MS;
  const hasAttendance = trend.some((w) => w.value > 0);

  const attendanceRate = data?.attendanceRate || 0;

  return (
    <PageTransition className="space-y-8 animate-[slide-up_0.4s_ease-out] pb-20 md:pb-0">
      <header className="flex flex-col md:flex-row justify-between md:items-end pb-4 border-b border-outline-variant/30 gap-4">
        <div>
          <h2 className="text-4xl md:text-5xl font-extrabold text-on-background font-display-lg-mobile md:font-display-lg">{t('title')}</h2>
          <p className="text-lg text-on-surface-variant mt-1">{t('subtitle', { name: profile?.display_name || '' })}</p>
        </div>
        <div className="hidden md:flex gap-3">
          <Link
            href="/priest/reports"
            title={t('openReports')}
            aria-label={t('openReports')}
            className="p-2 rounded-full border border-outline-variant text-on-surface-variant hover:bg-surface-variant transition-colors bg-surface-container-lowest"
          >
            <span className="material-symbols-outlined">download</span>
          </Link>
        </div>
      </header>

      {/* KPI Widgets */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* KPI 1 */}
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6 flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-primary/50 transition-colors">
          <div className="absolute -end-4 -top-4 w-24 h-24 bg-primary/5 rounded-full blur-xl group-hover:bg-primary/10 transition-colors"></div>
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-xs font-bold tracking-widest uppercase text-on-surface-variant">{t('enrolledStudents')}</h3>
            <span className="material-symbols-outlined text-outline">group</span>
          </div>
          <div className="flex items-end gap-3">
            <span className="text-2xl font-bold text-primary">{loading ? '...' : nf.format(data?.totalStudents || 0)}</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6 flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-primary/50 transition-colors">
          <div className="absolute -end-4 -top-4 w-24 h-24 bg-tertiary/5 rounded-full blur-xl group-hover:bg-tertiary/10 transition-colors"></div>
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-xs font-bold tracking-widest uppercase text-on-surface-variant">{t('attendanceRate')}</h3>
            <span className="material-symbols-outlined text-outline">school</span>
          </div>
          <div className="flex items-end gap-3">
            <span className="text-2xl font-bold text-primary">{loading ? '...' : t('percent', { value: nf.format(attendanceRate) })}</span>
          </div>
          <div className="w-full h-1 bg-surface-container mt-4 rounded-full overflow-hidden">
            <div className="h-full bg-tertiary rounded-full" style={{ width: `${attendanceRate}%` }}></div>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6 flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-primary/50 transition-colors">
          <div className="absolute -end-4 -top-4 w-24 h-24 bg-secondary/5 rounded-full blur-xl group-hover:bg-secondary/10 transition-colors"></div>
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-xs font-bold tracking-widest uppercase text-on-surface-variant">{t('totalLessons')}</h3>
            <span className="material-symbols-outlined text-outline">menu_book</span>
          </div>
          <div className="flex items-end gap-3">
            <span className="text-2xl font-bold text-primary">{loading ? '...' : nf.format(data?.totalLessons || 0)}</span>
          </div>
        </div>
      </section>

      {/* Dashboard Bento Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly attendance chart (Spans 8 cols) */}
        <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl border border-outline-variant p-6 flex flex-col shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-on-background">{t('attendanceTrend')}</h3>
          </div>
          <div className="flex-1 min-h-[300px] w-full relative rounded-lg border border-outline-variant/30 bg-background/50 overflow-hidden flex items-end px-4 pt-8 pb-4 gap-2">
            <div className="absolute inset-0 flex flex-col justify-between p-4 pointer-events-none opacity-20">
              <div className="w-full h-px bg-outline"></div>
              <div className="w-full h-px bg-outline"></div>
              <div className="w-full h-px bg-outline"></div>
              <div className="w-full h-px bg-outline"></div>
            </div>

            {insightsLoading ? (
              <div className="absolute inset-0 flex items-center justify-center text-on-surface-variant">...</div>
            ) : !hasAttendance ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-on-surface-variant gap-2">
                <span className="material-symbols-outlined text-[36px] opacity-40">bar_chart</span>
                <p className="text-sm">{t('noAttendance')}</p>
              </div>
            ) : (
              trend.map((w, i) => {
                const weekLabel = new Date(firstWeekStart + i * 7 * DAY_MS).toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' });
                return (
                  <div key={w.week} className="flex-1 h-full flex flex-col items-center justify-end group">
                    <span className="text-xs font-bold mb-1 opacity-0 group-hover:opacity-100 transition-opacity text-primary">
                      {t('percent', { value: nf.format(w.value) })}
                    </span>
                    <div
                      className="w-3/4 bg-primary/60 hover:bg-primary transition-colors rounded-t-sm"
                      style={{ height: `${Math.max(w.value, 2)}%` }}
                      title={t('weekOf', { date: weekLabel })}
                    ></div>
                    <span className="text-[10px] font-bold text-on-surface-variant mt-1 whitespace-nowrap">{weekLabel}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Events Calendar (Spans 4 cols) */}
        <div className="lg:col-span-4 bg-surface-container-lowest rounded-xl border border-outline-variant p-6 flex flex-col shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-on-background">{t('upcomingEvents')}</h3>
          </div>
          <div className="flex flex-col gap-4 flex-1">
            {eventsLoading ? (
              <p className="text-sm text-on-surface-variant">...</p>
            ) : upcomingEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center text-on-surface-variant flex-1 gap-2 py-6">
                <span className="material-symbols-outlined text-[36px] opacity-40">event_busy</span>
                <p className="text-sm">{t('noEvents')}</p>
              </div>
            ) : (
              upcomingEvents.map((ev) => {
                const d = new Date(ev.date);
                return (
                  <div key={ev.id} className="flex gap-4 items-start group">
                    <div className="flex flex-col items-center justify-center w-12 h-12 rounded-lg bg-surface-container text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors border border-outline-variant/50">
                      <span className="text-xs font-bold tracking-widest uppercase leading-none">{d.toLocaleDateString(dateLocale, { day: 'numeric' })}</span>
                      <span className="text-[10px] font-bold tracking-widest uppercase leading-none mt-1">{d.toLocaleDateString(dateLocale, { month: 'short' })}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-base font-bold text-on-surface truncate">{ev.title}</h4>
                      {ev.time && (
                        <p className="text-xs font-bold tracking-widest uppercase text-on-surface-variant flex items-center gap-1 mt-1">
                          <span className="material-symbols-outlined text-[14px]">schedule</span> <span dir="ltr">{ev.time}</span>
                        </p>
                      )}
                      {ev.location && (
                        <p className="text-xs font-bold tracking-widest uppercase text-on-surface-variant flex items-center gap-1 mt-1">
                          <span className="material-symbols-outlined text-[14px]">location_on</span> {ev.location}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Activity Log: no parish-wide activity endpoint exists yet, so show an honest empty state. */}
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden">
        <div className="p-6 border-b border-outline-variant/30 bg-surface-container-lowest">
          <h3 className="text-xl font-bold text-on-background">{t('recentActivity')}</h3>
        </div>
        <div className="p-8 flex flex-col items-center justify-center text-center text-on-surface-variant gap-2">
          <span className="material-symbols-outlined text-[36px] opacity-40">history</span>
          <p className="text-sm">{t('noActivity')}</p>
        </div>
      </section>
    </PageTransition>
  );
}
