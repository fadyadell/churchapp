'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Card, CardContent } from '@/components/ui';

const faqs = ['what', 'who', 'free', 'rewards', 'parents', 'arabic'];

export default function FAQPage() {
  const t = useTranslations('publicPages.faq');
  const appName = useTranslations('common')('appName');
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <div className="space-y-12 pb-12">
      <section className="text-center space-y-4 py-12">
        <h1 className="text-4xl font-black text-on-surface">{t('title')}</h1>
        <p className="text-on-surface-variant max-w-xl mx-auto">
          {t('subtitle', { appName })}
        </p>
      </section>

      <div className="max-w-3xl mx-auto px-4 md:px-8 space-y-3">
        {faqs.map((faq, i) => (
          <Card key={faq} className="border border-outline-variant bg-surface-container-lowest shadow-sm overflow-hidden">
            <button
              onClick={() => setOpenIdx(openIdx === i ? null : i)}
              className="w-full p-5 flex items-center justify-between text-start"
            >
              <h3 className="font-bold text-on-surface">{t(`items.${faq}.q`, { appName })}</h3>
              <span className={`material-symbols-outlined text-on-surface-variant transition-transform ${openIdx === i ? 'rotate-180' : ''}`}>
                expand_more
              </span>
            </button>
            {openIdx === i && (
              <CardContent className="px-5 pb-5 pt-0">
                <p className="text-sm text-on-surface-variant leading-relaxed">{t(`items.${faq}.a`, { appName })}</p>
              </CardContent>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
