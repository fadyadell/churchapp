'use client';

import { useLocale } from 'next-intl';
import { Card, CardContent, ProgressBar, BadgeTag } from '@/components/ui';
import { NoChildren, useParentChildren } from '@/components/parent/ChildPicker';

export default function ParentGamificationPage() {
  const isAr = useLocale() === 'ar';
  const { children, loading, error } = useParentChildren();

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div>
        <h1 className="text-2xl font-extrabold text-on-surface">{isAr ? 'تقدم الأبناء والمكافآت' : 'Children Progress & Rewards'}</h1>
        <p className="text-sm text-on-surface-variant mt-1">
          {isAr ? 'تابع نقاط الخبرة والنقاط والمكافآت المنتظرة لأبنائك.' : 'Track XP, points, and pending rewards for your children.'}
        </p>
      </div>
      {error && <p className="text-sm text-error font-bold">{error}</p>}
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
                        {isAr ? `المستوى ${child.level.number} · ${child.level.titleAr || child.level.title}` : `Level ${child.level.number} · ${child.level.title}`}
                      </p>
                    </div>
                  </div>
                  {child.rewardsPending > 0 && (
                    <BadgeTag variant="warning">
                      {isAr ? `${child.rewardsPending} مكافأة منتظرة` : `${child.rewardsPending} reward pending`}
                    </BadgeTag>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-surface-container-low text-center">
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase">XP</p>
                    <p className="text-xl font-extrabold text-primary">{child.totalXp}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-container-low text-center">
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase">{isAr ? 'النقاط' : 'Points'}</p>
                    <p className="text-xl font-extrabold text-tertiary">{child.totalPoints}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-container-low text-center">
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase">{isAr ? 'الشارات' : 'Badges'}</p>
                    <p className="text-xl font-extrabold text-secondary">{child.badges}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold text-on-surface-variant">
                    <span>{isAr ? 'التقدم للمستوى التالي' : 'Level progress'}</span>
                    <span>{child.totalXp} / {child.level.maxXp} XP</span>
                  </div>
                  <ProgressBar value={pct} size="md" />
                </div>

                <div className="pt-2 flex items-center gap-1.5 text-sm font-bold text-on-surface">
                  <span className="material-symbols-outlined text-[18px] text-orange-500">local_fire_department</span>
                  {isAr ? `${child.currentStreak} يوم متتالي` : `${child.currentStreak}-day streak`}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
