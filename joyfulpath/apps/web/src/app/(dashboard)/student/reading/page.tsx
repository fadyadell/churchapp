'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, Button, ProgressBar, PageTransition, HeroBanner } from '@/components/ui';
import { useMeJourney } from '@/hooks/useApiData';
import { apiClient } from '@/lib/apiClient';
import { useNotificationStore } from '@/stores/notifications.store';

export default function StudentReadingPage() {
  const t = useTranslations('studentPages.reading');
  const tCommon = useTranslations('common');
  const addToast = useNotificationStore((s) => s.addToast);
  const { data: journey, loading, reload } = useMeJourney();
  const [saving, setSaving] = useState(false);

  // The newest reading plan, and its first day that is not read yet.
  const plan = journey?.readingPlans?.[0];
  const days = plan?.chapters ?? [];
  const nextDay = days.find((d) => !d.read);
  const doneCount = days.filter((d) => d.read).length;
  const totalDays = plan?.durationDays || days.length;
  const progress = totalDays > 0 ? Math.round((doneCount / totalDays) * 100) : 0;
  const finished = days.length > 0 && !nextDay;

  const markRead = async () => {
    if (!plan || !nextDay) return;
    setSaving(true);
    try {
      await apiClient.post(`/reading-plans/${plan.id}/progress`, { day: nextDay.day });
      addToast(t('markedSuccess'), 'success');
      await reload();
    } catch (e: any) {
      addToast(e?.message || tCommon('error'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition className="space-y-6 max-w-4xl mx-auto">
      <HeroBanner
        title={t('title')}
        subtitle={t('subtitle')}
        icon={
          <span className="material-symbols-outlined text-secondary text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            auto_stories
          </span>
        }
      >
        {plan && (
          <div className="inline-flex items-center gap-2 bg-black/20 px-4 py-2 rounded-full">
            <span className="material-symbols-outlined text-orange-400" style={{ fontVariationSettings: "'FILL' 1" }}>local_fire_department</span>
            <span className="font-bold">{t('streakDays', { count: plan.streak ?? 0 })}</span>
          </div>
        )}
      </HeroBanner>

      {loading && !journey ? (
        <div className="flex items-center justify-center min-h-[20vh] text-on-surface-variant text-sm font-bold">
          {tCommon('loading')}
        </div>
      ) : !plan ? (
        <Card className="border border-outline-variant bg-surface-container-lowest">
          <CardContent className="p-8 text-center space-y-2">
            <span className="material-symbols-outlined text-[48px] text-outline">menu_book</span>
            <p className="text-sm font-bold text-on-surface-variant">{t('noPlan')}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
              <CardContent className="p-8">
                <div className="flex justify-between items-center gap-4 mb-6">
                  <h2 className="text-xl font-bold text-on-surface">{t('todaysReading')}</h2>
                  {nextDay && (
                    <span className="text-sm font-bold text-on-surface-variant">{t('dayNumber', { day: nextDay.day })}</span>
                  )}
                </div>

                {finished ? (
                  <div className="p-4 bg-success/10 rounded-lg text-center space-y-1">
                    <span className="material-symbols-outlined text-success text-[36px]">celebration</span>
                    <p className="font-bold text-on-surface">{t('planDone')}</p>
                  </div>
                ) : nextDay ? (
                  <div className="p-4 bg-surface-container rounded-lg border-s-4 border-primary">
                    <h3 className="font-bold text-lg text-on-surface">{nextDay.reference}</h3>
                    <p className="text-on-surface-variant mt-1 text-sm">{plan.title}</p>
                  </div>
                ) : (
                  <p className="text-sm text-on-surface-variant">{t('noDays')}</p>
                )}

                {nextDay && (
                  <div className="mt-8 flex justify-center">
                    <Button variant="primary" onClick={markRead} disabled={saving} size="lg" icon="done_all">
                      {saving ? t('saving') : t('markCompleted')}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
              <CardContent className="p-6 space-y-4">
                <h3 className="font-bold text-lg text-on-surface">{t('overallProgress')}</h3>
                <ProgressBar value={progress} size="lg" />
                <p className="text-xs text-center text-on-surface-variant">
                  {t('progressText', { done: doneCount, total: totalDays })}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
