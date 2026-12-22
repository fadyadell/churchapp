'use client';

import { useLocale } from 'next-intl';
import { Card, CardContent, BadgeTag } from '@/components/ui';
import { ChildPicker, NoChildren, useParentChildren } from '@/components/parent/ChildPicker';
import { useApiData } from '@/hooks/useApiData';

const STATUS: Record<string, [string, string, 'success' | 'warning' | 'error']> = {
  pending: ['Waiting for approval', 'في انتظار الموافقة', 'warning'],
  fulfilled: ['Handed over', 'تم التسليم', 'success'],
  rejected: ['Not approved', 'مرفوض', 'error'],
};

export default function RewardsPage() {
  const isAr = useLocale() === 'ar';
  const { children, selected, loading } = useParentChildren();
  const { data, error } = useApiData<any>(selected ? `/parent/rewards?child=${selected.id}` : null);

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div>
        <h1 className="text-2xl font-extrabold text-on-surface">{isAr ? 'المكافآت' : 'Rewards'}</h1>
        {selected && (
          <p className="text-sm text-on-surface-variant mt-1">
            {isAr ? `رصيد النقاط الحالي: ${selected.totalPoints}` : `Points available now: ${selected.totalPoints}`}
          </p>
        )}
      </div>
      {!loading && children.length === 0 && <NoChildren />}
      <ChildPicker children={children} selectedId={selected?.id} />
      {error && <p className="text-sm text-error font-bold">{error}</p>}

      <Card className="border border-outline-variant bg-surface-container-lowest">
        <CardContent className="p-0 divide-y divide-outline-variant/50">
          {data?.redemptions?.length === 0 && (
            <p className="p-4 text-sm text-on-surface-variant">{isAr ? 'لم يطلب أي مكافأة بعد' : 'No rewards requested yet'}</p>
          )}
          {data?.redemptions?.map((r: any) => {
            const [en, ar, variant] = STATUS[r.status] || [r.status, r.status, 'warning'];
            return (
              <div key={r.id} className="p-4 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-bold text-on-surface">{r.reward}</p>
                  <p className="text-xs text-on-surface-variant">
                    {r.costPoints} {isAr ? 'نقطة' : 'points'} · {new Date(r.requestedAt).toLocaleDateString(isAr ? 'ar-EG' : 'en-GB')}
                  </p>
                </div>
                <BadgeTag variant={variant}>{isAr ? ar : en}</BadgeTag>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
