'use client';

import { Card, CardContent, Button } from '@/components/ui';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useNotificationStore } from '@/stores/notifications.store';
import { useTranslations } from 'next-intl';

/** Stored category values (kept in English); labels come from translations. */
const CATEGORIES = [
  { value: 'Old Testament', key: 'oldTestament' },
  { value: 'New Testament', key: 'newTestament' },
  { value: 'Church History', key: 'churchHistory' },
  { value: 'Dogma', key: 'dogma' },
] as const;

export default function NewLessonPage() {
  const t = useTranslations('instructorPages.newLesson');
  const router = useRouter();
  const addToast = useNotificationStore((s: any) => s.addToast);
  const [classes, setClasses] = useState<any[]>([]);
  const [form, setForm] = useState({
    title: '',
    category: 'Old Testament',
    content: '',
    bibleReferences: '',
    classId: '',
    xpReward: 50,
    pointsReward: 10,
  });
  const [files, setFiles] = useState<FileList | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    async function fetchClasses() {
      try {
        const res = await fetch('/api/classes');
        if (res.ok) {
          const data = await res.json();
          const arr = Array.isArray(data) ? data : data?.data || [];
          setClasses(arr);
          const wanted = new URLSearchParams(window.location.search).get('classId');
          const initial = arr.find((c: any) => c.id === wanted) || arr[0];
          if (initial) {
            setForm((prev) => ({ ...prev, classId: initial.id }));
          }
        }
      } catch (e) {
        console.error('Failed to fetch classes', e);
      }
    }
    fetchClasses();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.classId) {
      addToast(t('selectClassFirst'), 'error');
      return;
    }
    setIsSubmitting(true);

    try {
      // 1. Create Lesson
      const lessonRes = await fetch('/api/lessons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title,
          category: form.category,
          content: form.content,
          bibleReferences: form.bibleReferences,
          classId: form.classId,
          xpReward: form.xpReward,
          pointsReward: form.pointsReward,
          status: 'published',
        })
      });

      if (!lessonRes.ok) {
        throw new Error(t('failed'));
      }

      const lesson = await lessonRes.json();

      // 2. Upload Files if any
      if (files && files.length > 0) {
        for (let i = 0; i < files.length; i++) {
          const formData = new FormData();
          formData.append('file', files[i]);
          
          await fetch(`/api/lessons/${lesson.id}/upload`, {
            method: 'POST',
            body: formData,
          });
        }
      }

      addToast(t('success'), 'success');
      router.back();
    } catch (e: any) {
      addToast(e.message || t('genericError'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto animate-[slide-up_0.4s_ease-out]">
      <h1 className="text-2xl font-extrabold flex items-center gap-2">
        <span className="material-symbols-outlined text-primary">menu_book</span>
        {t('title')}
      </h1>

      <Card className="border border-outline-variant bg-surface-container-lowest">
        <CardContent className="p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm font-bold mb-1">{t('classLabel')} *</label>
              <select
                required
                value={form.classId}
                onChange={(e) => setForm({ ...form, classId: e.target.value })}
                className="w-full p-2 border border-outline-variant rounded-md bg-surface-container-lowest"
              >
                {classes.length === 0 && <option value="">{t('noClasses')}</option>}
                {classes?.map(c => (
                  <option key={c.id} value={c.id}>{c.name}{c.gradeLevel ? ` (${c.gradeLevel})` : ''}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold mb-1">{t('titleLabel')} *</label>
              <input 
                type="text" 
                required 
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full p-2 border border-outline-variant rounded-md bg-surface-container-lowest" 
                placeholder={t('titlePlaceholder')} 
              />
            </div>
            
            <div>
              <label className="block text-sm font-bold mb-1">{t('categoryLabel')}</label>
              <select 
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full p-2 border border-outline-variant rounded-md bg-surface-container-lowest"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{t(`categories.${c.key}`)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold mb-1">{t('contentLabel')} *</label>
              <textarea 
                required 
                rows={6} 
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className="w-full p-2 border border-outline-variant rounded-md bg-surface-container-lowest" 
                placeholder={t('contentPlaceholder')} 
              />
            </div>

            <div>
              <label className="block text-sm font-bold mb-1">{t('bibleLabel')}</label>
              <input 
                type="text" 
                value={form.bibleReferences}
                onChange={(e) => setForm({ ...form, bibleReferences: e.target.value })}
                className="w-full p-2 border border-outline-variant rounded-md bg-surface-container-lowest" 
                placeholder={t('biblePlaceholder')} 
              />
            </div>

            <div className="pt-4 border-t border-outline-variant">
              <h3 className="text-sm font-bold mb-2">{t('attachments')}</h3>
              <input 
                type="file" 
                multiple 
                onChange={(e) => setFiles(e.target.files)}
                className="text-sm" 
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>{t('cancel')}</Button>
              <Button type="submit" variant="primary" disabled={isSubmitting}>
                {isSubmitting ? t('publishing') : t('publish')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
