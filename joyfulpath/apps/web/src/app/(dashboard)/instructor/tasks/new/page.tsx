'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Card, CardContent, Button } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';
import { apiClient } from '@/lib/apiClient';
import { useNotificationStore } from '@/stores/notifications.store';

const field = 'w-full p-2 border border-outline-variant rounded-md bg-surface-container-lowest';
const TASK_TYPES = ['memorization', 'reading', 'homework'] as const;

function NewTaskForm() {
  const t = useTranslations('instructorPages.newTask');
  const router = useRouter();
  const searchParams = useSearchParams();
  const addToast = useNotificationStore((s) => s.addToast);
  const { data } = useApiData<any>('/classes');
  const classes: any[] = Array.isArray(data) ? data : data?.data || [];

  const [form, setForm] = useState({
    classId: searchParams.get('classId') || '',
    title: '',
    taskType: 'memorization' as (typeof TASK_TYPES)[number],
    description: '',
    xpReward: 50,
    pointsReward: 10,
    dueDate: '',
  });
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
      await apiClient.post('/tasks', {
        classId,
        title: form.title.trim(),
        description: form.description.trim(),
        taskType: form.taskType,
        xpReward: form.xpReward,
        pointsReward: form.pointsReward,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : undefined,
      });
      addToast(t('success'), 'success');
      router.back();
    } catch (err: any) {
      addToast(err?.message || t('failed'), 'error');
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto animate-[slide-up_0.4s_ease-out]">
      <h1 className="text-2xl font-extrabold flex items-center gap-2">
        <span className="material-symbols-outlined text-orange-500">task</span>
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
              <label className="block text-sm font-bold mb-1">{t('typeLabel')}</label>
              <select className={field} value={form.taskType} onChange={set('taskType')}>
                {TASK_TYPES.map((type) => <option key={type} value={type}>{t(`types.${type}`)}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold mb-1">{t('descriptionLabel')}</label>
              <textarea required rows={4} className={field} value={form.description} onChange={set('description')} placeholder={t('descriptionPlaceholder')} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-bold mb-1">{t('xpLabel')}</label>
                <input type="number" min={0} max={1000} className={field} value={form.xpReward} onChange={set('xpReward')} />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">{t('pointsLabel')}</label>
                <input type="number" min={0} max={1000} className={field} value={form.pointsReward} onChange={set('pointsReward')} />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">{t('dueDateLabel')}</label>
                <input type="date" className={field} value={form.dueDate} onChange={set('dueDate')} />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => router.back()}>{t('cancel')}</Button>
              <Button type="submit" variant="primary" loading={saving} className="bg-orange-500 hover:bg-orange-600 text-white border-0">{t('submit')}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function NewTaskPage() {
  return (
    <Suspense fallback={null}>
      <NewTaskForm />
    </Suspense>
  );
}
