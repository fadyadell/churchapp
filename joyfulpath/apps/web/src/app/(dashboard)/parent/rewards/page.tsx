'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, BadgeTag } from '@/components/ui';
import { ChildPicker, NoChildren, useParentChildren } from '@/components/parent/ChildPicker';
import { useApiData } from '@/hooks/useApiData';

const STATUS: Record<string, 'success' | 'warning' | 'error'> = {
  pending: 'warning',
  fulfilled: 'success',
  rejected: 'error',
};

export default function RewardsPage() {
  const isAr = useLocale() === 'ar';
  const t = useTranslations('parentPages.rewards');
  const tc = useTranslations('parentPages.common');
  const { children, selected, loading } = useParentChildren();
  const { data, error } = useApiData<any>(selected ? `/parent/rewards?child=${selected.id}` : null);

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div>
        <h1 className="text-2xl font-extrabold text-on-surface">{t('title')}</h1>
        {selected && (
          <p className="text-sm text-on-surface-variant mt-1">
            {t('pointsNow', { points: selected.totalPoints })}
          </p>
        )}
      </div>
      {!loading && children.length === 0 && <NoChildren />}
      <ChildPicker children={children} selectedId={selected?.id} />
      {error && <p className="text-sm text-error font-bold">{tc('loadError')}</p>}

      <Card className="border border-outline-variant bg-surface-container-lowest">
        <CardContent className="p-0 divide-y divide-outline-variant/50">
          {data?.redemptions?.length === 0 && (
            <p className="p-4 text-sm text-on-surface-variant">{t('none')}</p>
          )}
          {data?.redemptions?.map((r: any) => {
            const variant = STATUS[r.status] || 'warning';
            return (
              <div key={r.id} className="p-4 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-bold text-on-surface">{r.reward}</p>
                  <p className="text-xs text-on-surface-variant">
                    {t('cost', { count: r.costPoints })} · {new Date(r.requestedAt).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}
                  </p>
                </div>
                <BadgeTag variant={variant}>{STATUS[r.status] ? t(`status.${r.status}`) : r.status}</BadgeTag>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
