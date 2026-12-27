'use client';

import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/components/ui';

export default function AboutPage() {
  const t = useTranslations('publicPages.about');
  const appName = useTranslations('common')('appName');

  return (
    <div className="space-y-20 pb-12">
      {/* Hero */}
      <section className="relative py-20 bg-gradient-to-br from-primary/5 via-surface-container-low to-background">
        <div className="max-w-5xl mx-auto px-4 md:px-8 text-center space-y-6">
          <motion.h1
            initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            className="text-4xl md:text-5xl font-black tracking-tight text-on-surface"
          >
            {t('title', { appName })}
          </motion.h1>
          <p className="text-on-surface-variant text-lg max-w-2xl mx-auto leading-relaxed">
            {t('intro', { appName })}
          </p>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="max-w-5xl mx-auto px-4 md:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
          <CardContent className="p-8 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-[32px] text-primary">visibility</span>
            </div>
            <h2 className="text-2xl font-extrabold text-on-surface">{t('visionTitle')}</h2>
            <p className="text-on-surface-variant leading-relaxed">
              {t('visionText')}
            </p>
          </CardContent>
        </Card>
        <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
          <CardContent className="p-8 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-tertiary/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-[32px] text-tertiary">flag</span>
            </div>
            <h2 className="text-2xl font-extrabold text-on-surface">{t('missionTitle')}</h2>
            <p className="text-on-surface-variant leading-relaxed">
              {t('missionText')}
            </p>
          </CardContent>
        </Card>
      </section>

      {/* About Sunday School */}
      <section className="bg-surface-container-low py-16">
        <div className="max-w-5xl mx-auto px-4 md:px-8 space-y-6 text-center">
          <h2 className="text-3xl font-extrabold text-on-surface">{t('sundaySchoolTitle')}</h2>
          <p className="text-on-surface-variant max-w-3xl mx-auto leading-relaxed">
            {t('sundaySchoolText')}
          </p>
        </div>
      </section>

      {/* About the Church */}
      <section className="max-w-5xl mx-auto px-4 md:px-8 space-y-6 text-center">
        <h2 className="text-3xl font-extrabold text-on-surface">{t('churchTitle')}</h2>
        <p className="text-on-surface-variant max-w-3xl mx-auto leading-relaxed">
          {t('churchText')}
        </p>
      </section>
    </div>
  );
}
