'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';

interface PrayerRow {
  id: string;
  studentName?: string;
  content?: string;
  isPrivate?: boolean;
  createdAt: string;
}

/** The three newest prayer requests from /prayer-requests. */
export function PrayerRequestsWidget() {
  const t = useTranslations('adminPages.widgets.prayers');
  const locale = useLocale();
  const dateLocale = locale === 'ar' ? 'ar-EG' : 'en-US';
  const { data, loading } = useApiData<PrayerRow[]>('/prayer-requests');
  const requests = (Array.isArray(data) ? data : []).slice(0, 3);

  return (
    <Card className="border-secondary/20 shadow-sm bg-surface-container-lowest h-full">
      <CardHeader className="pb-2 border-b border-outline-variant/30">
        <CardTitle className="text-sm font-bold flex items-center gap-2">
          <span className="material-symbols-outlined text-red-500 text-[18px]">volunteer_activism</span>
          {t('title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="space-y-4">
          {loading && requests.length === 0 && <p className="text-xs text-on-surface-variant">{t('loading')}</p>}
          {!loading && requests.length === 0 && <p className="text-xs text-on-surface-variant">{t('empty')}</p>}
          {requests.map((req) => (
            <div key={req.id} className="bg-surface-container-low p-3 rounded-lg border border-outline-variant/40">
              <p className="text-sm text-on-surface font-medium leading-relaxed">&quot;{req.content}&quot;</p>
              <div className="flex justify-between items-center mt-2">
                <span className="text-xs font-bold text-secondary">{req.studentName || t('anonymous')}</span>
                <span className="text-[10px] text-on-surface-variant">
                  {new Date(req.createdAt).toLocaleDateString(dateLocale)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
