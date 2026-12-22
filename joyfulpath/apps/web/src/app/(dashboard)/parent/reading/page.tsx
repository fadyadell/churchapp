'use client';

import { useLocale } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle, ProgressBar } from '@/components/ui';
import { ChildPicker, NoChildren, useParentChildren } from '@/components/parent/ChildPicker';
import { useApiData } from '@/hooks/useApiData';

export default function ReadingPage() {
  const isAr = useLocale() === 'ar';
  const { children, selected, loading } = useParentChildren();
  const { data, error } = useApiData<any>(selected ? `/parent/reading?child=${selected.id}` : null);

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <h1 className="text-2xl font-extrabold text-on-surface">{isAr ? 'القراءة والحفظ' : 'Reading & memory verses'}</h1>
      {!loading && children.length === 0 && <NoChildren />}
      <ChildPicker children={children} selectedId={selected?.id} />
      {error && <p className="text-sm text-error font-bold">{error}</p>}

      {data && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border border-outline-variant bg-surface-container-lowest">
            <CardHeader><CardTitle className="text-base">{isAr ? 'خطط القراءة' : 'Reading plans'}</CardTitle></CardHeader>
            <CardContent className="pt-0 space-y-4">
              {data.plans.length === 0 && <p className="text-sm text-on-surface-variant">{isAr ? 'لا توجد خطط قراءة بعد' : 'No reading plans yet'}</p>}
              {data.plans.map((p: any) => (
                <div key={p.id} className="space-y-1">
                  <div className="flex justify-between text-sm font-bold">
                    <span>{p.title}</span>
                    <span>{p.completedDays} / {p.durationDays}</span>
                  </div>
                  <ProgressBar value={p.percent} size="sm" />
                  {p.streak > 0 && <p className="text-xs text-on-surface-variant">🔥 {p.streak}</p>}
                </div>
              ))}
            </CardContent>
          </Card>
          <Card className="border border-outline-variant bg-surface-container-lowest">
            <CardHeader><CardTitle className="text-base">{isAr ? 'آيات الحفظ' : 'Memory verses'}</CardTitle></CardHeader>
            <CardContent className="pt-0 space-y-2 text-sm">
              {data.verses.length === 0 && <p className="text-on-surface-variant">{isAr ? 'لا توجد آيات بعد' : 'No verses yet'}</p>}
              {data.verses.map((v: any) => (
                <div key={v.id} className="flex justify-between">
                  <span className="font-bold">{v.reference}</span>
                  <span className={v.isMastered ? 'text-green-600 font-bold' : 'text-on-surface-variant'}>
                    {v.isMastered ? (isAr ? 'محفوظة' : 'Memorized') : (isAr ? 'قيد الحفظ' : 'Learning')}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
