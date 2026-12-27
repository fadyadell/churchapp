'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Card, CardContent, Button, PageTransition, HeroBanner, StaggerContainer, StaggerItem, ProgressBar } from '@/components/ui';
import { fetchMe } from '@/hooks/useUser';
import { apiClient } from '@/lib/apiClient';
import { useNotificationStore } from '@/stores/notifications.store';

interface AttendanceStats {
  attended: number;
  total: number;
  percentage: number;
}

export default function StudentAttendancePage() {
  const t = useTranslations('studentPages.attendance');
  const addToast = useNotificationStore((s) => s.addToast);
  const [token, setToken] = useState('');
  const [checkedIn, setCheckedIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [className, setClassName] = useState('');
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const loadStats = async () => {
    try {
      const me = await fetchMe();
      const data = await apiClient.get('/classes');
      const classes: any[] = Array.isArray(data) ? data : data?.data || [];
      const mine =
        classes.find((c) => (c.members || []).some((m: any) => m.userId === me?.id && m.role === 'student')) || classes[0];
      if (!me?.id || !mine?.id) {
        setStats(null);
        return;
      }
      setClassName(mine.name || '');
      setStats(await apiClient.get(`/attendance/percentage/${mine.id}/${me.id}`));
    } catch {
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = token.trim();
    if (!code) return;
    setSubmitting(true);
    try {
      await apiClient.post('/attendance/qr/scan', { token: code });
      setCheckedIn(true);
      loadStats();
    } catch (err: any) {
      addToast(err?.message || t('checkInFailed'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="space-y-6">
      <HeroBanner
        title={t('title')}
        subtitle={t('subtitle')}
        icon={
          <span className="material-symbols-outlined text-secondary text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            fact_check
          </span>
        }
      />

      <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StaggerItem>
          <Card className="border border-outline-variant bg-surface-container-lowest shadow-card h-full">
            <CardContent className="p-8 text-center space-y-6">
              <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary">
                <span className="material-symbols-outlined text-[48px]">qr_code_scanner</span>
              </div>

              {!checkedIn ? (
                <div className="space-y-4">
                  <Link href="/student/qr" className="block">
                    <Button fullWidth variant="primary" size="lg" icon="qr_code_scanner">
                      {t('scanCode')}
                    </Button>
                  </Link>
                  <form onSubmit={handleCheckIn} className="space-y-3 pt-4 border-t border-outline-variant/50">
                    <h3 className="font-bold text-on-surface text-sm">{t('enterCode')}</h3>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder={t('codePlaceholder')}
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      className="w-full text-center text-base font-bold font-mono p-3 border-2 border-outline-variant rounded-xl focus:border-primary focus:ring-0 bg-surface-container-lowest text-on-surface"
                    />
                    <Button fullWidth variant="outline" type="submit" disabled={submitting || !token.trim()}>
                      {submitting ? t('checkingIn') : t('checkIn')}
                    </Button>
                  </form>
                </div>
              ) : (
                <div className="space-y-2 animate-[celebrate_0.6s_ease-out]">
                  <h3 className="font-bold text-success text-xl flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                    {t('checkedInTitle')}
                  </h3>
                  <p className="text-sm text-on-surface-variant">{t('checkedInDesc')}</p>
                  <div className="mt-4 inline-flex items-center gap-2 bg-secondary/10 text-secondary font-bold px-4 py-2 rounded-full text-sm glow-gold">
                    <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
                    {t('xpReward', { xp: 20 })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="border border-outline-variant bg-surface-container-lowest shadow-card h-full">
            <CardContent className="p-6 space-y-4">
              <h3 className="font-bold text-on-surface">{t('myAttendance')}</h3>
              {statsLoading ? (
                <div className="animate-pulse space-y-3">
                  <div className="h-6 bg-surface-container rounded" />
                  <div className="h-4 bg-surface-container rounded" />
                </div>
              ) : !stats ? (
                <p className="text-sm text-on-surface-variant">{t('noClass')}</p>
              ) : stats.total === 0 ? (
                <p className="text-sm text-on-surface-variant">{t('noRecords')}</p>
              ) : (
                <div className="space-y-3">
                  {className && <p className="text-xs font-bold text-on-surface-variant">{className}</p>}
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-on-surface">{t('attendanceRate')}</span>
                    <span className="text-primary font-black" dir="ltr">{Math.round(stats.percentage)}%</span>
                  </div>
                  <ProgressBar value={stats.percentage} size="lg" />
                  <p className="text-xs text-on-surface-variant font-bold">
                    {t('attendedOf', { attended: stats.attended, total: stats.total })}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </StaggerItem>
      </StaggerContainer>
    </PageTransition>
  );
}
