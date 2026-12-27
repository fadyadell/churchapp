'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardTitle, Button, Modal, Input, SearchBar } from '@/components/ui';
import { useNotificationStore } from '@/stores/notifications.store';

interface Classroom {
  id: string;
  name: string;
  instructorNames: string[];
  studentsCount: number;
  gradeLevel: string | null;
}

const GRADE_LEVELS = ['Grades 1-3', 'Grades 4-6', 'Grades 7+'] as const;
const GRADE_KEYS: Record<string, string> = {
  'Grades 1-3': 'grades1to3',
  'Grades 4-6': 'grades4to6',
  'Grades 7+': 'grades7plus',
};

/** API class (with members) -> this page's card. */
function fromApi(c: any): Classroom {
  const members: any[] = Array.isArray(c.members) ? c.members : [];
  const fullName = (u: any) => `${u?.firstName ?? ''} ${u?.lastName ?? ''}`.trim();
  return {
    id: c.id,
    name: c.name ?? '',
    gradeLevel: c.gradeLevel ?? null,
    instructorNames: members.filter((m) => m.role === 'instructor').map((m) => fullName(m.user)).filter(Boolean),
    studentsCount: members.filter((m) => m.role === 'student').length,
  };
}

export default function AdminClasses() {
  const t = useTranslations('adminPages.classes');
  const addToast = useNotificationStore(s => s.addToast);

  const [classes, setClasses] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [name, setName] = useState('');
  const [gradeLevel, setGradeLevel] = useState<string>(GRADE_LEVELS[0]);

  const gradeLabel = (g: string | null) => (g && GRADE_KEYS[g] ? t(GRADE_KEYS[g]) : g || t('noGrade'));

  const fetchClasses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/classes');
      if (res.ok) {
        const data = await res.json();
        setClasses((Array.isArray(data) ? data : data?.data || []).map(fromApi));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClasses();
  }, [fetchClasses]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const filteredClasses = useMemo(() => {
    if (!searchQuery) return classes;
    const q = searchQuery.toLowerCase();
    return classes.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.instructorNames.some((n) => n.toLowerCase().includes(q)) ||
        (c.gradeLevel || '').toLowerCase().includes(q)
    );
  }, [classes, searchQuery]);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setGradeLevel(GRADE_LEVELS[0]);
    setIsOpen(true);
  };

  const openEdit = (c: Classroom) => {
    setEditingId(c.id);
    setName(c.name);
    setGradeLevel(c.gradeLevel || GRADE_LEVELS[0]);
    setIsOpen(true);
  };

  const handleSave = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast(t('fillName'), 'error');
      return;
    }

    try {
      const res = await fetch(editingId ? `/api/classes/${editingId}` : '/api/classes', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), gradeLevel }),
      });

      if (!res.ok) throw new Error('Failed to save');

      addToast(t('saved'), 'success');
      setIsOpen(false);
      setEditingId(null);
      fetchClasses();
    } catch (e) {
      addToast(t('saveFailed'), 'error');
    }
  }, [name, gradeLevel, editingId, addToast, t, fetchClasses]);

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">
            {t('title')}
          </h1>
          <p className="text-on-surface-variant text-sm">
            {t('description')}
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={openCreate} icon="add" iconPosition="start">
          {t('addClass')}
        </Button>
      </div>

      {/* Search Bar */}
      <SearchBar
        onSearch={handleSearch}
        placeholder={t('searchPlaceholder')}
        resultCount={filteredClasses.length}
        totalCount={classes.length}
      />

      {/* List of classes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredClasses.map((c) => (
          <Card key={c.id} className="border border-outline-variant bg-surface-container-lowest shadow-card flex flex-col justify-between">
            <CardContent className="p-6 space-y-4">
              <div className="flex justify-between items-start gap-4">
                <span className="text-xs font-black bg-primary/10 text-primary px-2.5 py-1 rounded-full border border-primary/20">
                  {gradeLabel(c.gradeLevel)}
                </span>
                <span className="text-xs font-bold text-outline">
                  {t('studentsCount', { count: c.studentsCount })}
                </span>
              </div>

              <div className="space-y-1">
                <CardTitle className="text-xl font-black text-on-surface">
                  {c.name}
                </CardTitle>
                <p className="text-xs text-on-surface-variant">
                  <strong>{t('servant')}</strong> {c.instructorNames.length ? c.instructorNames.join(', ') : t('noServant')}
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button variant="ghost" size="sm" className="h-9 px-3 text-xs" onClick={() => openEdit(c)}>
                  {t('edit')}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {loading ? (
          <div className="col-span-full text-center py-16 bg-surface-container-lowest border border-outline-variant/60 rounded-2xl">
            <span className="material-symbols-outlined text-[48px] text-outline animate-spin">refresh</span>
            <p className="text-on-surface-variant text-sm font-bold mt-2">{t('loading')}</p>
          </div>
        ) : filteredClasses.length === 0 ? (
          <div className="col-span-full text-center py-16 bg-surface-container-lowest border border-outline-variant/60 rounded-2xl">
            <span className="material-symbols-outlined text-[48px] text-outline">school</span>
            <p className="text-on-surface-variant text-sm font-bold mt-2">{t('empty')}</p>
          </div>
        ) : null}
      </div>

      {/* Create / Edit Modal */}
      {isOpen && (
        <Modal isOpen={true} onClose={() => setIsOpen(false)} title={editingId ? t('editTitle') : t('createTitle')}>
          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant">{t('className')}</label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder={t('classNamePlaceholder')} />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant">{t('gradeLevel')}</label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full p-3 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface text-sm font-medium"
              >
                {GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>{gradeLabel(g)}</option>
                ))}
                {!GRADE_KEYS[gradeLevel] && <option value={gradeLevel}>{gradeLevel}</option>}
              </select>
            </div>

            <div className="flex gap-3 justify-end pt-4 border-t border-outline-variant">
              <Button variant="outline" size="sm" type="button" onClick={() => setIsOpen(false)}>
                {t('cancel')}
              </Button>
              <Button variant="primary" size="sm" type="submit">
                {editingId ? t('saveChanges') : t('create')}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
