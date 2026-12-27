'use client';

import { useTranslations } from 'next-intl';
import { AdminAnalyticsDashboard } from '@/components/features/analytics/AdminAnalyticsDashboard';

/** Lesson completion, quiz results, tasks and top students across all classes. */
export default function PriestProgressPage() {
  const t = useTranslations('priestPages.progress');
  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <h1 className="text-2xl font-extrabold text-on-surface">{t('title')}</h1>
      <AdminAnalyticsDashboard />
    </div>
  );
}
