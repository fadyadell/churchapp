'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, Button } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';
import { apiClient } from '@/lib/apiClient';
import { useNotificationStore } from '@/stores/notifications.store';

const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-orange-100 text-orange-700',
  accepted: 'bg-green-100 text-green-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  revise: 'bg-yellow-100 text-yellow-700',
};

export default function ReviewTaskPage() {
  const t = useTranslations('instructorPages.taskReview');
  const locale = useLocale();
  const dateLocale = locale === 'ar' ? 'ar-EG' : 'en-US';
  const params = useParams();
  const router = useRouter();
  const taskId = params.taskId as string;
  const addToast = useNotificationStore((s) => s.addToast);

  const { data: task } = useApiData<any>(`/tasks/${taskId}`);
  const { data: allSubs, loading, error, reload } = useApiData<any[]>('/tasks/submissions');
  const submissions = (Array.isArray(allSubs) ? allSubs : []).filter((s) => s.taskId === taskId);

  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [xp, setXp] = useState<Record<string, number>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const statusLabel = (status: string) =>
    ['pending', 'accepted', 'approved', 'rejected', 'revise'].includes(status) ? t(`status.${status}`) : status;

  const handleGrade = async (id: string) => {
    setSavingId(id);
    try {
      await apiClient.patch(`/tasks/submissions/${id}/review`, {
        status: 'accepted',
        feedback: feedback[id]?.trim() || undefined,
        xpAwarded: xp[id] ?? task?.xpReward ?? undefined,
      });
      addToast(t('graded'), 'success');
      reload();
    } catch (e: any) {
      addToast(e?.message || t('gradeFailed'), 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-[slide-up_0.4s_ease-out]">
      <div className="flex justify-between items-center gap-3">
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <span className="material-symbols-outlined text-secondary">assignment</span>
          {task?.title ? t('titleWithTask', { task: task.title }) : t('title')}
        </h1>
        <Button variant="outline" onClick={() => router.back()}>{t('back')}</Button>
      </div>

      {error && <p className="text-sm text-error font-bold">{error}</p>}

      <div className="space-y-4">
        {!loading && submissions.length === 0 && (
          <div className="p-8 text-center text-on-surface-variant bg-surface-container-lowest border border-outline-variant rounded-xl">
            {t('empty')}
          </div>
        )}
        {submissions.map((sub) => (
          <Card key={sub.id} className="border border-outline-variant bg-surface-container-lowest shadow-sm">
            <CardContent className="p-6 space-y-4">
              <div className="flex justify-between items-center border-b border-outline-variant/50 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                    {sub.studentName?.[0]}
                  </div>
                  <div>
                    <h3 className="font-bold text-on-surface">{sub.studentName}</h3>
                    <p className="text-xs text-on-surface-variant">
                      {t('submittedAt', { date: new Date(sub.submittedAt).toLocaleString(dateLocale, { dateStyle: 'medium', timeStyle: 'short' }) })}
                    </p>
                  </div>
                </div>
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${STATUS_STYLE[sub.status] || 'bg-gray-100 text-gray-700'}`}>
                  {statusLabel(sub.status)}
                </span>
              </div>

              {sub.submissionText && (
                <div className="p-4 bg-surface-container rounded-lg text-sm italic whitespace-pre-line">
                  &ldquo;{sub.submissionText}&rdquo;
                </div>
              )}

              {sub.attachmentUrl && (
                <a href={sub.attachmentUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">
                  <span className="material-symbols-outlined text-[16px]">attach_file</span>
                  {t('openAttachment')}
                </a>
              )}

              {sub.status === 'pending' && (
                <div className="pt-2 flex flex-wrap items-end gap-4">
                  <div className="flex-1 min-w-[180px]">
                    <label className="block text-xs font-bold mb-1">{t('feedbackLabel')}</label>
                    <input
                      type="text"
                      className="w-full p-2 border border-outline-variant rounded-md text-sm"
                      placeholder={t('feedbackPlaceholder')}
                      value={feedback[sub.id] || ''}
                      onChange={(e) => setFeedback((f) => ({ ...f, [sub.id]: e.target.value }))}
                    />
                  </div>
                  <div className="w-28">
                    <label className="block text-xs font-bold mb-1">{t('xpLabel')}</label>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      className="w-full p-2 border border-outline-variant rounded-md text-sm"
                      value={xp[sub.id] ?? task?.xpReward ?? 0}
                      onChange={(e) => setXp((x) => ({ ...x, [sub.id]: Number(e.target.value) }))}
                    />
                  </div>
                  <Button variant="success" size="sm" loading={savingId === sub.id} onClick={() => handleGrade(sub.id)}>
                    {t('submitGrade')}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
