'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle, Button, ProgressBar } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';

function downloadCsv(name: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = '\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function PriestReportsPage() {
  const t = useTranslations('priestPages.reports');
  const isAr = useLocale() === 'ar';
  const { data, loading, error } = useApiData<any>('/analytics/insights');

  if (loading && !data) return <p className="p-8 text-center text-on-surface-variant font-bold">{t('loading')}</p>;
  if (error || !data) return <p className="p-8 text-center text-error font-bold">{error || t('noData')}</p>;

  const avgAttendance = data.attendanceTrend.length
    ? Math.round(data.attendanceTrend.reduce((a: number, w: any) => a + w.value, 0) / data.attendanceTrend.length)
    : 0;

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-on-surface">{t('title')}</h1>
        <Button
          variant="outline"
          size="sm"
          icon="download"
          onClick={() =>
            downloadCsv('joyfulpath-report.csv', [
              [t('csvSection'), t('csvItem'), t('csvValue')],
              [t('csvGeneral'), t('csvChildrenCount'), data.totalStudents],
              [t('csvGeneral'), t('csvAvgAttendance'), `${avgAttendance}%`],
              ...data.attendanceTrend.map((w: any) => [t('csvWeeklyAttendance'), w.week, `${w.value}%`]),
              ...data.classPerformance.map((c: any) => [t('csvClassAttendance'), c.name, `${c.value}%`]),
              ...data.retentionFunnel.map((f: any) => [t('csvRetention'), isAr ? f.stageAr : f.stage, `${f.count} (${f.pct}%)`]),
              ...data.topStudents.map((s: any) => [t('csvTopStudents'), s.name, `${s.xp} XP`]),
            ])
          }
        >
          {t('downloadCsv')}
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          [t('kpiChildren'), data.totalStudents],
          [t('kpiAvgAttendance'), `${avgAttendance}%`],
          [t('kpiPointsAwarded'), data.totalPointsAwarded],
          [t('kpiPointsRedeemed'), data.totalPointsRedeemed],
        ].map(([label, value]) => (
          <Card key={String(label)} className="bg-surface-container-lowest border-outline-variant/50">
            <CardContent className="p-4 text-center">
              <p className="text-xs font-bold text-on-surface-variant mb-1">{label}</p>
              <p className="text-2xl font-black text-primary">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border border-outline-variant bg-surface-container-lowest">
          <CardHeader><CardTitle className="text-base">{t('classAttendance')}</CardTitle></CardHeader>
          <CardContent className="pt-0 space-y-3">
            {data.classPerformance.length === 0 && <p className="text-sm text-on-surface-variant">{t('noClassAttendance')}</p>}
            {data.classPerformance.map((c: any) => (
              <div key={c.name} className="space-y-1">
                <div className="flex justify-between text-sm font-bold"><span>{c.name}</span><span>{c.value}%</span></div>
                <ProgressBar value={c.value} size="sm" />
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="border border-outline-variant bg-surface-container-lowest">
          <CardHeader><CardTitle className="text-base">{t('retention')}</CardTitle></CardHeader>
          <CardContent className="pt-0 space-y-3">
            {data.retentionFunnel.map((f: any) => (
              <div key={f.stage} className="space-y-1">
                <div className="flex justify-between text-sm font-bold"><span>{isAr ? f.stageAr : f.stage}</span><span>{f.count} ({f.pct}%)</span></div>
                <ProgressBar value={f.pct} size="sm" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
