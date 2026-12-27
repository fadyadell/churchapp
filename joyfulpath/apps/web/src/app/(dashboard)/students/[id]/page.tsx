'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';

export default function StudentProfilePage() {
  const { id } = useParams();
  const [student, setStudent] = useState<any>(null);
  const [siblings, setSiblings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const t = useTranslations('parentPages.student');
  const locale = useLocale();
  const na = t('notAvailable');
  const known = (group: 'genders' | 'roles', value: string | null | undefined, list: string[]) =>
    value && list.includes(value) ? t(`${group}.${value}`) : value || na;

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch(`/api/users/${id}`);
        if (res.ok) {
          const data = await res.json();
          setStudent(data);
        }
        
        const sibRes = await fetch(`/api/users/${id}/siblings`);
        if (sibRes.ok) {
          const sibData = await sibRes.json();
          setSiblings(sibData);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [id]);

  if (loading) return <div className="p-8">{t('loading')}</div>;
  if (!student) return <div className="p-8">{t('notFound')}</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Profile */}
      <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant p-6 flex flex-col md:flex-row gap-6 items-center md:items-start">
        <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center text-primary text-3xl font-bold">
          {student.firstName?.[0]}{student.lastName?.[0]}
        </div>
        <div className="flex-1 text-center md:text-start">
          <h1 className="text-3xl font-bold text-on-surface">{student.displayName || `${student.firstName} ${student.lastName}`}</h1>
          <p className="text-on-surface-variant">@{student.username} • {known('roles', student.role, ['student', 'parent', 'instructor', 'priest', 'admin'])}</p>
          <div className="mt-4 flex flex-wrap gap-4 justify-center md:justify-start">
            <div className="px-4 py-2 bg-primary/10 rounded-lg">
              <p className="text-xs font-bold text-on-surface-variant">{t('xp')}</p>
              <p className="text-lg font-black text-primary">{student.totalXp}</p>
            </div>
            <div className="px-4 py-2 bg-secondary/10 rounded-lg">
              <p className="text-xs font-bold text-on-surface-variant">{t('points')}</p>
              <p className="text-lg font-black text-secondary">{student.totalPoints}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal & Education Info */}
        <div className="space-y-6">
          <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant p-6">
            <h2 className="text-xl font-bold text-on-surface mb-4">{t('personalEducation')}</h2>
            <div className="space-y-3">
              <div className="flex justify-between border-b border-outline-variant pb-2">
                <span className="text-on-surface-variant font-medium">{t('gender')}</span>
                <span className="text-on-surface font-semibold">{known('genders', student.gender, ['male', 'female'])}</span>
              </div>
              <div className="flex justify-between border-b border-outline-variant pb-2">
                <span className="text-on-surface-variant font-medium">{t('dateOfBirth')}</span>
                <span className="text-on-surface font-semibold">{student.dateOfBirth ? new Date(student.dateOfBirth).toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-US') : na}</span>
              </div>
              <div className="flex justify-between border-b border-outline-variant pb-2">
                <span className="text-on-surface-variant font-medium">{t('phone')}</span>
                <span className="text-on-surface font-semibold">{student.phone || na}</span>
              </div>
              <div className="flex justify-between border-b border-outline-variant pb-2">
                <span className="text-on-surface-variant font-medium">{t('address')}</span>
                <span className="text-on-surface font-semibold">{student.address || na}</span>
              </div>
              <div className="flex justify-between border-b border-outline-variant pb-2">
                <span className="text-on-surface-variant font-medium">{t('school')}</span>
                <span className="text-on-surface font-semibold">{student.school || na}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant font-medium">{t('schoolYear')}</span>
                <span className="text-on-surface font-semibold">{student.schoolYear || na}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Family & Church Info */}
        <div className="space-y-6">
          <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant p-6">
            <h2 className="text-xl font-bold text-on-surface mb-4">{t('family')}</h2>
            <div className="space-y-3">
              <h3 className="font-semibold text-primary">{t('parents')}</h3>
              <p className="text-sm text-on-surface-variant">{student.familyId ? t('linkedFamily', { id: student.familyId }) : t('noFamily')}</p>
              
              <h3 className="font-semibold text-primary mt-4">{t('siblings')}</h3>
              {siblings.length === 0 ? (
                <p className="text-sm text-on-surface-variant">{t('noSiblings')}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {siblings?.map(sib => (
                    <a key={sib.id} href={`/students/${sib.id}`} className="text-sm text-blue-600 hover:underline">
                      {sib.firstName} {sib.lastName}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
