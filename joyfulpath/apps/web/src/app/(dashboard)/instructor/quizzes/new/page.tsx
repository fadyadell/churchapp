'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Card, CardContent, Button } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';
import { apiClient } from '@/lib/apiClient';
import { useNotificationStore } from '@/stores/notifications.store';

const field = 'w-full p-2 border border-outline-variant rounded-md bg-surface-container-lowest';

export default function NewQuizPage() {
  const t = useTranslations('instructorPages.newQuiz');
  const router = useRouter();
  const addToast = useNotificationStore((s) => s.addToast);
  const { data } = useApiData<any>('/classes');
  const classes: any[] = Array.isArray(data) ? data : data?.data || [];
  const [form, setForm] = useState({ classId: '', title: '', description: '', minutes: 15, maxAttempts: 1, passingScore: 70, xpReward: 100, pointsReward: 10 });
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.type === 'number' ? Number(e.target.value) : e.target.value }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const classId = form.classId || classes[0]?.id;
    if (!classId) {
      addToast(t('noClassError'), 'error');
      return;
    }
    setSaving(true);
    try {
      const quiz = await apiClient.post('/quizzes', {
        classId,
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        timeLimitSeconds: form.minutes > 0 ? form.minutes * 60 : undefined,
        maxAttempts: form.maxAttempts,
        passingScore: form.passingScore,
        xpReward: form.xpReward,
        pointsReward: form.pointsReward,
        status: 'published',
      });
      router.push(`/instructor/quizzes/${quiz.id}/builder`);
    } catch (err: any) {
      addToast(err?.message || t('failed'), 'error');
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto animate-[slide-up_0.4s_ease-out]">
      <h1 className="text-2xl font-extrabold flex items-center gap-2">
        <span className="material-symbols-outlined text-primary">quiz</span>
        {t('title')}
      </h1>

      <Card className="border border-outline-variant bg-surface-container-lowest">
        <CardContent className="p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm font-bold mb-1">{t('classLabel')}</label>
              <select className={field} value={form.classId || classes[0]?.id || ''} onChange={set('classId')} required>
                {classes.length === 0 && <option value="">{t('noClasses')}</option>}
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold mb-1">{t('titleLabel')}</label>
              <input type="text" required className={field} value={form.title} onChange={set('title')} placeholder={t('titlePlaceholder')} />
            </div>
            <div>
              <label className="block text-sm font-bold mb-1">{t('descriptionLabel')}</label>
              <textarea rows={3} className={field} value={form.description} onChange={set('description')} placeholder={t('descriptionPlaceholder')} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold mb-1">{t('timeLimitLabel')}</label>
                <input type="number" min={0} className={field} value={form.minutes} onChange={set('minutes')} />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">{t('maxAttemptsLabel')}</label>
                <input type="number" min={1} className={field} value={form.maxAttempts} onChange={set('maxAttempts')} />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">{t('passingScoreLabel')}</label>
                <input type="number" min={0} max={100} className={field} value={form.passingScore} onChange={set('passingScore')} />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">{t('xpLabel')}</label>
                <input type="number" min={0} className={field} value={form.xpReward} onChange={set('xpReward')} />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant">
              <Button type="button" variant="outline" onClick={() => router.back()}>{t('cancel')}</Button>
              <Button type="submit" variant="primary" loading={saving}>{t('submit')}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
