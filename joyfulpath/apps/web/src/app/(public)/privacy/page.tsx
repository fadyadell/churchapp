import { getTranslations } from 'next-intl/server';

export default async function PrivacyPage() {
  const t = await getTranslations('publicPages.privacy');
  return (
    <div className="container mx-auto px-4 py-16 max-w-4xl">
      <h1 className="text-4xl font-black mb-8 text-primary">{t('title')}</h1>
      <div className="prose max-w-none">
        <p>{t('body')}</p>
      </div>
    </div>
  );
}
