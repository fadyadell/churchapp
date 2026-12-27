'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/components/ui';

const saints = [
  { key: 'mark', icon: 'church', color: 'bg-red-100 text-red-600' },
  { key: 'athanasius', icon: 'shield', color: 'bg-blue-100 text-blue-600' },
  { key: 'cyril', icon: 'auto_stories', color: 'bg-purple-100 text-purple-600' },
  { key: 'anthony', icon: 'landscape', color: 'bg-amber-100 text-amber-700' },
  { key: 'mary', icon: 'star', color: 'bg-sky-100 text-sky-600' },
  { key: 'george', icon: 'military_tech', color: 'bg-green-100 text-green-600' },
  { key: 'mina', icon: 'flare', color: 'bg-orange-100 text-orange-600' },
  { key: 'shenouda', icon: 'school', color: 'bg-indigo-100 text-indigo-600' },
];

export default function SaintsPage() {
  const t = useTranslations('publicPages.saints');

  return (
    <div className="space-y-12 pb-12">
      <section className="text-center space-y-4 py-12">
        <h1 className="text-4xl font-black text-on-surface">{t('title')}</h1>
        <p className="text-on-surface-variant max-w-xl mx-auto">
          {t('subtitle')}
        </p>
      </section>

      <div className="max-w-6xl mx-auto px-4 md:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {saints.map((saint) => (
          <Card key={saint.key} className="border border-outline-variant bg-surface-container-lowest shadow-sm hover:translate-y-[-4px] transition-transform duration-200 cursor-pointer">
            <CardContent className="p-6 space-y-4 text-center">
              <div className={`w-16 h-16 mx-auto rounded-full ${saint.color} flex items-center justify-center`}>
                <span className="material-symbols-outlined text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>{saint.icon}</span>
              </div>
              <div>
                <h3 className="font-extrabold text-on-surface">{t(`items.${saint.key}.name`)}</h3>
                <p className="text-xs text-on-surface-variant mt-1">{t(`items.${saint.key}.title`)}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
