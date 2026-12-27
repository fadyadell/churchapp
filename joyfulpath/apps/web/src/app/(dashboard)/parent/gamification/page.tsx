'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, ProgressBar, BadgeTag } from '@/components/ui';
import { NoChildren, useParentChildren } from '@/components/parent/ChildPicker';

export default function ParentGamificationPage() {
  const isAr = useLocale() === 'ar';
  const t = useTranslations('parentPages.gamification');
  const tc = useTranslations('parentPages.common');
  const { children, loading, error } = useParentChildren();

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div>
        <h1 className="text-2xl font-extrabold text-on-surface">{t('title')}</h1>
        <p className="text-sm text-on-surface-variant mt-1">
          {t('subtitle')}
        </p>
      </div>
      {error && <p className="text-sm text-error font-bold">{tc('loadError')}</p>}
      {!loading && children.length === 0 && <NoChildren />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {children.map((child) => {
          const range = Math.max(1, child.level.maxXp - child.level.minXp);
          const pct = Math.min(100, Math.max(0, ((child.totalXp - child.level.minXp) / range) * 100));
          return (
            <Card key={child.id} className="border border-outline-variant bg-surface-container-lowest shadow-sm">
              <CardContent className="p-6 space-y-4">
                <div className="flex justify-between items-center pb-4 border-b border-outline-variant/60">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black text-xl">
                      {child.displayName.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-lg text-on-surface">{child.displayName}</h3>
                      <p className="text-xs text-on-surface-variant font-bold">
                        {t('levelLine', { number: child.level.number, title: (isAr ? child.level.titleAr : null) || child.level.title })}
                      </p>
                    </div>
                  </div>
                  {child.rewardsPending > 0 && (
                    <BadgeTag variant="warning">
                      {t('rewardsPending', { count: child.rewardsPending })}
                    </BadgeTag>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-surface-container-low text-center">
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase">{t('xp')}</p>
                    <p className="text-xl font-extrabold text-primary">{child.totalXp}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-container-low text-center">
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase">{t('points')}</p>
                    <p className="text-xl font-extrabold text-tertiary">{child.totalPoints}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-container-low text-center">
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase">{t('badges')}</p>
                    <p className="text-xl font-extrabold text-secondary">{child.badges}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold text-on-surface-variant">
                    <span>{t('levelProgress')}</span>
                    <span>{child.totalXp} / {child.level.maxXp} XP</span>
                  </div>
                  <ProgressBar value={pct} size="md" />
                </div>

                <div className="pt-2 flex items-center gap-1.5 text-sm font-bold text-on-surface">
                  <span className="material-symbols-outlined text-[18px] text-orange-500">local_fire_department</span>
                  {t('streak', { count: child.currentStreak })}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
