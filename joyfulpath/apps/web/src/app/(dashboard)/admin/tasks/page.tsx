'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Card, CardContent, CardTitle, Button, Modal, SearchBar } from '@/components/ui';
import { useNotificationStore } from '@/stores/notifications.store';

interface Submission {
  id: string;
  studentName: string;
  taskTitle: string;
  submissionText: string;
  submittedAt: string;
  points: number;
  attachmentUrl: string | null;
}

const REVIEWED = ['accepted', 'approved', 'rejected'];

/** File name shown for an attachment link. */
const fileNameOf = (url: string) => {
  try {
    return decodeURIComponent(url.split('?')[0].split('/').pop() || url);
  } catch {
    return url;
  }
};

/** API submission -> this page's row. */
function fromApi(s: any): Submission {
  return {
    id: s.id,
    studentName: s.studentName || '',
    taskTitle: s.taskTitleEn || s.taskTitleAr || '',
    submissionText: s.submissionText || '',
    submittedAt: s.submittedAt,
    points: s.points ?? 0,
    attachmentUrl: s.attachmentUrl || null,
  };
}

export default function AdminTasks() {
  const tTasks = useTranslations('tasks');
  const tCommon = useTranslations('common');
  const t = useTranslations('adminPages.tasks');
  const addToast = useNotificationStore(s => s.addToast);

  const locale = useLocale();
  const dateLocale = locale === 'ar' ? 'ar-EG' : 'en-US';
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [selectedSub, setSelectedSub] = useState<Submission | null>(null);
  const [feedback, setFeedback] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Task creation states
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskPoints, setNewTaskPoints] = useState('30');
  const [newTaskClassId, setNewTaskClassId] = useState('');

  const fetchSubmissions = useCallback(async () => {
    try {
      const res = await fetch('/api/tasks/submissions');
      if (res.ok) {
        const data = await res.json();
        const list: any[] = Array.isArray(data) ? data : data?.data || [];
        // Only submissions that still need a review.
        setSubmissions(list.filter((s) => !REVIEWED.includes(s.status)).map(fromApi));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    fetchSubmissions();
    async function loadClasses() {
      try {
        const res = await fetch('/api/classes');
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data?.data || [];
          setClasses(list);
          if (list.length > 0) setNewTaskClassId(list[0].id);
        }
      } catch (e) {}
    }
    loadClasses();
  }, [fetchSubmissions]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const filteredSubmissions = useMemo(() => {
    if (!searchQuery) return submissions;
    const q = searchQuery.toLowerCase();
    return submissions.filter((sub) =>
      sub.studentName.toLowerCase().includes(q) ||
      sub.taskTitle.toLowerCase().includes(q) ||
      sub.submissionText.toLowerCase().includes(q)
    );
  }, [submissions, searchQuery]);

  const handleReview = useCallback(async (id: string, approved: boolean) => {
    try {
      const res = await fetch(`/api/tasks/submissions/${id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        // XP and points default to the task's own rewards on the server.
        body: JSON.stringify({ status: approved ? 'accepted' : 'rejected', feedback })
      });
      if (res.ok) {
        setSubmissions((prev) => prev.filter((sub) => sub.id !== id));
        setSelectedSub(null);
        setFeedback('');
        addToast(
          approved ? tTasks('approveSuccess') : tTasks('rejectSuccess'),
          'success'
        );
      } else {
        addToast(t('reviewFailed'), 'error');
      }
    } catch (e) {
      addToast(tCommon('error'), 'error');
    }
  }, [addToast, tTasks, tCommon, t, feedback]);

  const handleCreateTask = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskDescription.trim() || !newTaskClassId) return;

    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId: newTaskClassId,
          title: newTaskTitle.trim(),
          description: newTaskDescription.trim(),
          taskType: 'homework',
          pointsReward: parseInt(newTaskPoints) || 0,
        })
      });

      if (res.ok) {
        addToast(t('created'), 'success');
        setIsCreatingTask(false);
        setNewTaskTitle('');
        setNewTaskDescription('');
      } else {
        const err = await res.json().catch(() => ({}));
        addToast(err?.message ? String(err.message) : t('createFailed'), 'error');
      }
    } catch (e) {
      addToast(tCommon('error'), 'error');
    }
  }, [newTaskTitle, newTaskDescription, newTaskPoints, newTaskClassId, addToast, t, tCommon]);

  const attachmentCount = submissions.filter((s) => s.attachmentUrl).length;

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">
            {tTasks('reviewPending')}
          </h1>
          <p className="text-on-surface-variant text-sm max-w-2xl">
            {tTasks('instructorDescription')}
          </p>
        </div>
        <Button
          onClick={() => setIsCreatingTask(true)}
          className="bg-primary text-on-primary px-6 h-11"
        >
          <span className="material-symbols-outlined me-2">add</span>
          {t('createTask')}
        </Button>
      </div>

      {/* Search Bar */}
      <SearchBar
        onSearch={handleSearch}
        placeholder={tCommon('search')}
        resultCount={filteredSubmissions.length}
        totalCount={submissions.length}
      />

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="flex items-center gap-3 p-4 bg-surface-container-lowest border border-outline-variant rounded-xl">
          <div className="w-10 h-10 rounded-full bg-yellow-50 flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px] text-yellow-600" style={{ fontVariationSettings: "'FILL' 1" }}>pending</span>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-on-surface">{submissions.length}</p>
            <p className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider">{t('pending')}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4 bg-surface-container-lowest border border-outline-variant rounded-xl">
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px] text-blue-500" style={{ fontVariationSettings: "'FILL' 1" }}>attach_file</span>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-on-surface">{attachmentCount}</p>
            <p className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider">{t('attachments')}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4 bg-surface-container-lowest border border-outline-variant rounded-xl">
          <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px] text-green-600" style={{ fontVariationSettings: "'FILL' 1" }}>groups</span>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-on-surface">{new Set(submissions.map(s => s.studentName)).size}</p>
            <p className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider">{t('students')}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredSubmissions.map((sub) => (
          <Card key={sub.id} className="border border-outline-variant bg-surface-container-lowest shadow-sm">
            <CardContent className="p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-black text-primary bg-primary/10 px-2.5 py-1 rounded-full border border-primary/20">
                      {sub.studentName}
                    </span>
                    <span className="text-xs font-bold text-outline">
                      {tTasks('submittedAt', { time: new Date(sub.submittedAt).toLocaleString(dateLocale, { dateStyle: 'medium', timeStyle: 'short' }) })}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <CardTitle className="text-lg font-black text-on-surface leading-tight">
                      {sub.taskTitle}
                    </CardTitle>
                    <p className="text-xs text-on-surface-variant line-clamp-2">
                      {sub.submissionText}
                    </p>
                  </div>
                </div>

                <div className="flex items-center">
                  <Button variant="primary" size="sm" onClick={() => setSelectedSub(sub)}>
                    {tTasks('grade')}
                  </Button>
                </div>
              </div>

              {/* Attached File Preview */}
              {sub.attachmentUrl && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-outline-variant/40">
                  <div className="flex items-center gap-2 px-3 py-2 bg-surface-container rounded-lg border border-outline-variant/60 text-xs">
                    <div className="w-6 h-6 rounded flex items-center justify-center text-orange-500 bg-orange-50">
                      <span className="material-symbols-outlined text-[14px]">description</span>
                    </div>
                    <span className="font-bold text-on-surface max-w-[180px] truncate">{fileNameOf(sub.attachmentUrl)}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}

        {filteredSubmissions.length === 0 && (
          <div className="text-center py-16 bg-surface-container-lowest border border-outline-variant/60 rounded-2xl">
            <span className="material-symbols-outlined text-[48px] text-outline">task_alt</span>
            <p className="text-on-surface-variant text-sm font-bold mt-2">{tTasks('noPending')}</p>
          </div>
        )}
      </div>

      {/* Review Dialog */}
      {selectedSub && (
        <Modal isOpen={true} onClose={() => setSelectedSub(null)} title={tTasks('grade')}>
          <div className="space-y-6 pt-2">
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-bold text-outline">
                <span>{tTasks('studentNameLabel', { name: selectedSub.studentName })}</span>
                <span>{tTasks('rewardLabel', { points: selectedSub.points })}</span>
              </div>
              <h4 className="text-sm font-black text-on-surface">
                {selectedSub.taskTitle}
              </h4>
            </div>

            <div className="p-4 bg-surface-container rounded-xl border border-outline-variant/60">
              <p className="text-xs font-bold text-on-surface-variant mb-1">{tTasks('studentSubmission')}</p>
              <p className="text-sm text-on-surface leading-relaxed whitespace-pre-line">
                {selectedSub.submissionText}
              </p>
            </div>

            {/* Attached File in Review */}
            {selectedSub.attachmentUrl && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[14px]">attach_file</span>
                  {t('attachedFiles')}
                </h4>
                <div className="flex items-center justify-between p-3 bg-surface-container rounded-xl border border-outline-variant/60">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center text-orange-500 bg-orange-50">
                      <span className="material-symbols-outlined text-[18px]">description</span>
                    </div>
                    <p className="text-xs font-bold text-on-surface truncate">{fileNameOf(selectedSub.attachmentUrl)}</p>
                  </div>
                  <a
                    href={selectedSub.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20 transition-colors duration-150"
                  >
                    <span className="material-symbols-outlined text-[16px]">download</span>
                    {t('download')}
                  </a>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant">
                {t('feedbackLabel')}
              </label>
              <textarea
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder={t('feedbackPlaceholder')}
                className="w-full p-4 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary text-sm font-medium leading-relaxed"
              />
            </div>

            <div className="flex gap-3 justify-end pt-4 border-t border-outline-variant">
              <Button variant="outline" size="sm" onClick={() => setSelectedSub(null)}>
                {tCommon('cancel')}
              </Button>
              <Button variant="danger" size="sm" onClick={() => handleReview(selectedSub.id, false)}>
                {tTasks('rejectBtn')}
              </Button>
              <Button variant="success" size="sm" onClick={() => handleReview(selectedSub.id, true)}>
                {tTasks('approveBtn')}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Create Task Modal */}
      {isCreatingTask && (
        <Modal
          isOpen={true}
          onClose={() => setIsCreatingTask(false)}
          title={t('createTask')}
        >
          <form onSubmit={handleCreateTask} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant">
                {t('class')}
              </label>
              <select
                value={newTaskClassId}
                onChange={(e) => setNewTaskClassId(e.target.value)}
                className="w-full p-3 rounded-xl border border-outline-variant bg-surface-container-low text-sm font-medium focus:outline-none focus:border-primary"
              >
                {classes.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant">
                {t('taskTitle')}
              </label>
              <input
                required
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder={t('taskTitlePlaceholder')}
                className="w-full p-3 rounded-xl border border-outline-variant bg-surface-container-low text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant">
                {t('taskDescription')}
              </label>
              <textarea
                required
                rows={3}
                value={newTaskDescription}
                onChange={(e) => setNewTaskDescription(e.target.value)}
                className="w-full p-3 rounded-xl border border-outline-variant bg-surface-container-low text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant">
                {t('points')}
              </label>
              <input
                type="number"
                min="0"
                value={newTaskPoints}
                onChange={(e) => setNewTaskPoints(e.target.value)}
                className="w-full p-3 rounded-xl border border-outline-variant bg-surface-container-low text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex gap-3 justify-end pt-4 border-t border-outline-variant">
              <Button variant="outline" size="sm" type="button" onClick={() => setIsCreatingTask(false)}>
                {tCommon('cancel')}
              </Button>
              <Button variant="primary" size="sm" type="submit" disabled={!newTaskClassId}>
                {tCommon('create')}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
