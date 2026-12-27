'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';

/** Overall attendance rate and headcounts from /analytics/dashboard. */
export function AttendanceOverview() {
  const t = useTranslations('adminPages.widgets.attendance');
  const locale = useLocale();
  const numLocale = locale === 'ar' ? 'ar-EG' : 'en-US';
  const { data, loading } = useApiData<{ totalStudents?: number; activeUsers?: number; attendanceRate?: number }>(
    '/analytics/dashboard',
  );
  const rate = typeof data?.attendanceRate === 'number' ? data.attendanceRate : null;
  const n = (v?: number) => (typeof v === 'number' ? v.toLocaleString(numLocale) : '…');

  return (
    <Card className="border-secondary/20 shadow-sm bg-surface-container-lowest h-full">
      <CardContent className="p-4 flex flex-col h-full">
        <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[18px]">event_available</span>
          {t('title')}
        </h3>
        {!loading && !data ? (
          <p className="text-xs text-on-surface-variant">{t('noData')}</p>
        ) : (
          <>
            <div className="flex-1 flex items-center justify-around">
              <div className="text-center">
                <p className="text-3xl font-extrabold text-green-600">{rate === null ? '…' : `${rate}%`}</p>
                <p className="text-xs text-on-surface-variant font-medium mt-1">{t('rate')}</p>
              </div>
              <div className="w-px h-12 bg-outline-variant/40"></div>
              <div className="text-center">
                <p className="text-3xl font-extrabold text-on-surface">{n(data?.totalStudents)}</p>
                <p className="text-xs text-on-surface-variant font-medium mt-1">{t('totalStudents')}</p>
              </div>
              <div className="w-px h-12 bg-outline-variant/40"></div>
              <div className="text-center">
                <p className="text-3xl font-extrabold text-primary">{n(data?.activeUsers)}</p>
                <p className="text-xs text-on-surface-variant font-medium mt-1">{t('activeUsers')}</p>
              </div>
            </div>
            <div className="mt-4 bg-surface-container rounded-full h-2 overflow-hidden">
              <div className="bg-green-500 h-full" style={{ width: `${rate ?? 0}%` }}></div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
