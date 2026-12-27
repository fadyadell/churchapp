'use client';

import { useTranslations, useLocale } from 'next-intl';
import { Card, CardContent, CardTitle, ProgressBar, Button } from '@/components/ui';
import { useMeChallenges, type MeChallenge } from '@/hooks/useApiData';
import { apiClient } from '@/lib/apiClient';
import { useNotificationStore } from '@/stores/notifications.store';

const COLUMNS: { type: MeChallenge['type']; icon: string; iconClass: string; titleKey: 'daily' | 'weekly' | 'seasonal' }[] = [
  { type: 'daily', icon: 'today', iconClass: 'text-orange-500', titleKey: 'daily' },
  { type: 'weekly', icon: 'date_range', iconClass: 'text-primary', titleKey: 'weekly' },
  { type: 'seasonal', icon: 'workspace_premium', iconClass: 'text-purple-500', titleKey: 'seasonal' },
];

export default function StudentChallenges() {
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const t = useTranslations('studentPages.challenges');
  const isAr = useLocale() === 'ar';
  const { data, reload, error, loading } = useMeChallenges();
  const challenges = (data ?? []).map((c) => ({
    ...c,
    title: (isAr ? c.titleAr : c.title) || c.title,
    description: (isAr ? c.descriptionAr : c.description) || c.description,
  }));
  const addToast = useNotificationStore((s) => s.addToast);

  const handleClaim = async (id: string, title: string) => {
    try {
      const res = await apiClient.post(`/me/challenges/${id}/claim`);
      addToast(t('claimSuccess', { xp: res.xpAwarded ?? 0, points: res.pointsAwarded ?? 0, title }), 'success');
      reload();
    } catch (e: any) {
      addToast(e?.message || tCommon('error'), 'error');
    }
  };

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">{tNav('challenges')}</h1>
        <p className="text-on-surface-variant text-sm">{t('subtitle')}</p>
      </div>

      {error && (
        <div className="rounded-xl border border-error/40 bg-error/5 p-3 text-sm text-error font-bold">{error}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {COLUMNS.map((col) => {
          const list = challenges.filter((c) => c.type === col.type);
          return (
            <div key={col.type} className="space-y-4">
              <h2 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                <span className={`material-symbols-outlined ${col.iconClass}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                  {col.icon}
                </span>
                {t(col.titleKey)}
              </h2>

              <div className="space-y-4">
                {loading && !data && <p className="text-xs text-on-surface-variant font-bold">{tCommon('loading')}</p>}
                {!loading && list.length === 0 && (
                  <p className="text-xs text-on-surface-variant font-medium p-4 rounded-xl border border-dashed border-outline-variant text-center">
                    {t('empty')}
                  </p>
                )}
                {list.map((c) => {
                  const progressPct = c.target > 0 ? Math.min(100, Math.max(0, (c.current / c.target) * 100)) : 0;
                  return (
                    <Card key={c.id} className="border border-outline-variant bg-surface-container-lowest shadow-sm hover:shadow-md transition-all">
                      <CardContent className="p-5 space-y-4">
                        <div className="space-y-1">
                          <CardTitle className="text-sm font-extrabold text-on-surface leading-tight">{c.title}</CardTitle>
                          <p className="text-xs text-on-surface-variant leading-relaxed font-medium">{c.description}</p>
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-xs font-bold text-on-surface-variant">
                            <span>{t('progress')}</span>
                            <span dir="ltr">
                              {c.current} / {c.target}
                            </span>
                          </div>
                          <ProgressBar value={progressPct} size="md" />
                        </div>

                        <div className="flex justify-between items-center pt-3 border-t border-outline-variant/40">
                          <div className="flex flex-col text-[10px] font-bold text-secondary">
                            <span>{t('xpReward', { xp: c.xpReward })}</span>
                            <span>{t('pointsReward', { points: c.pointsReward })}</span>
                          </div>

                          {c.claimed ? (
                            <span className="text-xs text-success font-extrabold flex items-center gap-1">
                              <span className="material-symbols-outlined text-[16px]">check_circle</span>
                              {t('claimed')}
                            </span>
                          ) : c.isCompleted ? (
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() => handleClaim(c.id, c.title)}
                              className="h-8 px-4 text-xs font-bold"
                            >
                              {t('claim')}
                            </Button>
                          ) : (
                            <span className="text-xs text-outline font-bold">{t('inProgress')}</span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
