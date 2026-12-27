'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Card, CardContent, Button } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';
import { apiClient } from '@/lib/apiClient';
import { useNotificationStore } from '@/stores/notifications.store';

type Draft = { type: 'MCQ' | 'TF'; text: string; options: string[]; answer: number; points: number };
const blank = (type: Draft['type'], tfLabels: [string, string]): Draft =>
  type === 'TF'
    ? { type, text: '', options: [...tfLabels], answer: 0, points: 10 }
    : { type, text: '', options: ['', ''], answer: 0, points: 10 };

export default function QuizBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations('instructorPages.quizBuilder');
  const router = useRouter();
  const addToast = useNotificationStore((s) => s.addToast);
  const { data: quiz, reload, error } = useApiData<any>(`/quizzes/${id}`);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const questions: any[] = quiz?.questions ?? [];
  const tfLabels: [string, string] = [t('true'), t('false')];

  const saveDraft = async () => {
    if (!draft) return;
    const options = draft.options.map((o) => o.trim());
    if (!draft.text.trim() || options.some((o) => !o)) {
      addToast(t('fillAll'), 'error');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post(`/quizzes/${id}/questions`, {
        questionType: draft.type,
        questionText: draft.text.trim(),
        pointsValue: draft.points,
        answers: options.map((answerText, i) => ({ answerText, isCorrect: i === draft.answer })),
      });
      setDraft(null);
      reload();
    } catch (e: any) {
      addToast(e?.message || t('saveFailed'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (questionId: string) => {
    try {
      await apiClient.delete(`/quizzes/questions/${questionId}`);
      reload();
    } catch (e: any) {
      addToast(e?.message || t('removeFailed'), 'error');
    }
  };

  if (error) return <p className="p-8 text-center text-error font-bold">{error}</p>;

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-[slide-up_0.4s_ease-out]">
      <div className="flex justify-between items-center gap-3">
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">build</span>
          {quiz?.title || t('title')}
        </h1>
        <Button
          variant="success"
          disabled={questions.length === 0}
          onClick={() => {
            addToast(t('saved'), 'success');
            router.push('/instructor/quizzes');
          }}
        >
          {t('done')}
        </Button>
      </div>

      <div className="space-y-3">
        {questions.length === 0 && !draft && (
          <div className="p-8 text-center text-on-surface-variant bg-surface-container-lowest border border-outline-variant rounded-xl">
            {t('empty')}
          </div>
        )}
        {questions.map((q, idx) => (
          <Card key={q.id} className="border border-outline-variant bg-surface-container-lowest">
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between items-start gap-3">
                <p className="font-bold text-sm">{idx + 1}. {q.questionText}</p>
                <button className="text-xs text-on-surface-variant hover:text-error" onClick={() => remove(q.id)}>{t('remove')}</button>
              </div>
              <ul className="ps-4 text-sm space-y-1">
                {q.answers?.map((a: any) => (
                  <li key={a.id} className={a.isCorrect ? 'text-green-600 font-bold' : 'text-on-surface-variant'}>
                    {a.isCorrect ? '✓ ' : '• '}{a.answerText}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      {draft ? (
        <Card className="border-2 border-primary/40 bg-surface-container-lowest">
          <CardContent className="p-4 space-y-3">
            <span className="text-xs font-bold bg-primary/10 text-primary px-2 py-1 rounded">{draft.type === 'TF' ? t('typeTf') : t('typeMcq')}</span>
            <input
              type="text"
              className="w-full p-2 border border-outline-variant rounded text-sm"
              placeholder={t('questionPlaceholder')}
              value={draft.text}
              onChange={(e) => setDraft({ ...draft, text: e.target.value })}
            />
            <div className="space-y-2 ps-4 border-s-2 border-outline-variant">
              {draft.options.map((o, oIdx) => (
                <div key={oIdx} className="flex items-center gap-2">
                  <input type="radio" name="correct" checked={draft.answer === oIdx} onChange={() => setDraft({ ...draft, answer: oIdx })} title={t('correctAnswer')} />
                  <input
                    type="text"
                    className="w-full p-1.5 border border-outline-variant rounded text-sm"
                    placeholder={t('optionPlaceholder', { n: oIdx + 1 })}
                    value={o}
                    disabled={draft.type === 'TF'}
                    onChange={(e) => setDraft({ ...draft, options: draft.options.map((x, i) => (i === oIdx ? e.target.value : x)) })}
                  />
                </div>
              ))}
              {draft.type === 'MCQ' && draft.options.length < 6 && (
                <Button variant="outline" size="sm" className="text-xs py-1 h-7" onClick={() => setDraft({ ...draft, options: [...draft.options, ''] })}>
                  {t('addOption')}
                </Button>
              )}
              <p className="text-xs text-on-surface-variant">{t('selectCorrect')}</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setDraft(null)}>{t('cancel')}</Button>
              <Button variant="primary" size="sm" loading={saving} onClick={saveDraft}>{t('saveQuestion')}</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="flex gap-3">
          <Button variant="outline" size="sm" onClick={() => setDraft(blank('MCQ', tfLabels))}>{t('addMcq')}</Button>
          <Button variant="outline" size="sm" onClick={() => setDraft(blank('TF', tfLabels))}>{t('addTf')}</Button>
        </div>
      )}
    </div>
  );
}
