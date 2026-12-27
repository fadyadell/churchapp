'use client';

import { useParams } from 'next/navigation';
import { Card, CardContent, Button } from '@/components/ui';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import useSWR from 'swr';
import { apiClient } from '@/lib/apiClient';

export default function InstructorClassHub() {
  const params = useParams();
  const classId = params.id as string;
  const t = useTranslations('instructorPages.classHub');
  const locale = useLocale();
  const dateLocale = locale === 'ar' ? 'ar-EG' : 'en-US';
  const { data: cls } = useSWR(`/classes/${classId}`, (url) => apiClient.get(url));
  
  const { data: lessons = [] } = useSWR(`/lessons/class/${classId}`, (url) => apiClient.get(url));
  const { data: tasks = [] } = useSWR(`/tasks/class/${classId}`, (url) => apiClient.get(url));

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div className="relative rounded-3xl overflow-hidden p-8 bg-gradient-to-br from-indigo-900 to-indigo-800 text-white shadow-xl">
        <h1 className="text-3xl font-extrabold">{cls?.name || t('title')}</h1>
        <p className="opacity-80">{t('subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border border-outline-variant bg-surface-container-lowest">
          <CardContent className="p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold flex items-center gap-2"><span className="material-symbols-outlined text-primary">menu_book</span>{t('lessons')}</h3>
              <Link href={`/instructor/lessons/new?classId=${classId}`}>
                <Button size="sm" variant="primary">{t('newLesson')}</Button>
              </Link>
            </div>
            <div className="space-y-3">
              {lessons?.length === 0 && <p className="text-sm text-on-surface-variant">{t('noLessons')}</p>}
              {lessons?.map((lesson: any) => (
                <div key={lesson.id} className="flex justify-between items-center p-3 rounded-lg border border-outline-variant hover:bg-surface-container transition">
                  <div>
                    <p className="font-bold text-sm">{lesson.title}</p>
                    {lesson.category && <p className="text-xs text-on-surface-variant">{lesson.category}</p>}
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-md ${lesson.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>{['published', 'draft', 'archived'].includes(lesson.status) ? t(`lessonStatus.${lesson.status}`) : lesson.status}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border border-outline-variant bg-surface-container-lowest">
          <CardContent className="p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold flex items-center gap-2"><span className="material-symbols-outlined text-orange-500">task</span>{t('tasks')}</h3>
              <Link href={`/instructor/tasks/new?classId=${classId}`}>
                <Button size="sm" variant="outline" className="text-orange-600 border-orange-200">{t('newTask')}</Button>
              </Link>
            </div>
            <div className="space-y-3">
              {tasks?.length === 0 && <p className="text-sm text-on-surface-variant">{t('noTasks')}</p>}
              {tasks?.map((task: any) => (
                <div key={task.id} className="flex justify-between items-center p-3 rounded-lg border border-outline-variant hover:bg-surface-container transition">
                  <div>
                    <p className="font-bold text-sm">{task.title}</p>
                    <p className="text-xs text-on-surface-variant">{task.dueDate ? t('due', { date: new Date(task.dueDate).toLocaleDateString(dateLocale) }) : t('noDueDate')}</p>
                  </div>
                  <Link href={`/instructor/tasks/${task.id}`}>
                    <Button size="sm" variant="secondary" className="h-7 text-xs">{t('submissions', { count: Array.isArray(task.submissions) ? task.submissions.length : (task.submissions ?? 0) })}</Button>
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
