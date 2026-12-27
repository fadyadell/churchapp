'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';

/**
 * Upcoming birthdays. The API has no endpoint that lists children's birthdays yet,
 * so this shows an empty state instead of made-up names.
 */
export function BirthdaysList() {
  const t = useTranslations('adminPages.widgets.birthdays');

  return (
    <Card className="border-secondary/20 shadow-sm bg-surface-container-lowest">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-bold flex items-center gap-2">
          <span className="material-symbols-outlined text-secondary text-[18px]">cake</span>
          {t('title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center text-center gap-1 py-4">
          <span className="material-symbols-outlined text-[28px] text-outline">cake</span>
          <p className="text-sm font-bold text-on-surface-variant">{t('empty')}</p>
        </div>
      </CardContent>
    </Card>
  );
}
