'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';

interface TimelineItem {
  id: string;
  title: string;
  when: Date;
  kind: 'task' | 'event';
}

/** Upcoming task due dates (/tasks) and events (/events), soonest first. */
export function TasksTimeline() {
  const t = useTranslations('adminPages.widgets.timeline');
  const locale = useLocale();
  const dateLocale = locale === 'ar' ? 'ar-EG' : 'en-US';
  const tasks = useApiData<any[]>('/tasks');
  const events = useApiData<any[]>('/events');

  const now = Date.now();
  const items: TimelineItem[] = [
    ...(Array.isArray(tasks.data) ? tasks.data : [])
      .filter((x) => x.dueDate && x.status !== 'archived')
      .map((x) => ({ id: `t-${x.id}`, title: x.title, when: new Date(x.dueDate), kind: 'task' as const })),
    ...(Array.isArray(events.data) ? events.data : [])
      .filter((x) => x.date)
      .map((x) => ({
        id: `e-${x.id}`,
        title: x.title,
        when: new Date(`${String(x.date).slice(0, 10)}T${x.time || '00:00'}`),
        kind: 'event' as const,
      })),
  ]
    .filter((x) => !Number.isNaN(x.when.getTime()) && x.when.getTime() >= now)
    .sort((a, b) => a.when.getTime() - b.when.getTime())
    .slice(0, 5);

  const loading = tasks.loading || events.loading;
  const soon = now + 24 * 60 * 60 * 1000;

  return (
    <Card className="border-secondary/20 shadow-sm bg-surface-container-lowest">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-bold flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[18px]">task_alt</span>
          {t('title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-xs text-on-surface-variant">{loading ? t('loading') : t('empty')}</p>
        ) : (
          <div className="space-y-4 relative before:absolute before:inset-y-0 before:end-2 before:w-0.5 before:bg-outline-variant/30">
            {items.map((item) => (
              <div key={item.id} className="relative pe-6">
                <span className={`absolute end-[3px] top-1.5 w-2 h-2 rounded-full border-2 border-surface-container-lowest ${item.when.getTime() < soon ? 'bg-red-500 ring-2 ring-red-200' : 'bg-primary'}`}></span>
                <div>
                  <p className="text-sm font-bold text-on-surface leading-tight">{item.title}</p>
                  <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">{item.kind === 'event' ? 'event' : 'schedule'}</span>
                    {item.kind === 'event' ? t('event') : t('taskDue')} ·{' '}
                    {item.when.toLocaleString(dateLocale, { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
