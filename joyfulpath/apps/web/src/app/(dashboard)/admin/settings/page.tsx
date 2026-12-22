'use client';

import { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Card, CardContent, CardTitle, CardHeader, Button, Input } from '@/components/ui';
import { useNotificationStore } from '@/stores/notifications.store';
import { apiClient } from '@/lib/apiClient';

export default function AdminSettings() {
  const tNav = useTranslations('nav');
  const tSettings = useTranslations('settings');
  const tCommon = useTranslations('common');
  const addToast = useNotificationStore(s => s.addToast);

  const locale = useLocale();
  const isAr = locale === 'ar';
  const [maintenance, setMaintenance] = useState(false);
  const [allowRegister, setAllowRegister] = useState(true);
  const [xpMultiplier, setXpMultiplier] = useState(1);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiClient
      .get('/admin/settings')
      .then((s: any) => {
        setMaintenance(!!s.maintenanceMode);
        setAllowRegister(!!s.allowRegistrations);
        setXpMultiplier(Number(s.xpMultiplier) || 1);
      })
      .catch((e: any) => addToast(e?.message || tCommon('error'), 'error'));
  }, [addToast, tCommon]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.patch('/admin/settings', {
        maintenanceMode: maintenance,
        allowRegistrations: allowRegister,
        xpMultiplier,
      });
      addToast(tSettings('settingsSaved'), 'success');
    } catch (err: any) {
      addToast(err?.message || tCommon('error'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out] max-w-4xl">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">
          {tNav('settings')}
        </h1>
        <p className="text-on-surface-variant text-sm">
          {tSettings('description')}
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">

        {/* Toggle Preferences Card */}
        <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-black">{tSettings('featurePreferences')}</CardTitle>
          </CardHeader>
          <CardContent className="p-6 pt-0 space-y-4">
            <div className="flex items-center justify-between p-4 bg-surface-container rounded-xl border border-outline-variant/60">
              <div className="space-y-0.5">
                <p className="text-sm font-extrabold text-on-surface">{tSettings('maintenanceMode')}</p>
                <p className="text-xs text-on-surface-variant">{tSettings('maintenanceSub')}</p>
              </div>
              <input
                type="checkbox"
                checked={maintenance}
                onChange={(e) => setMaintenance(e.target.checked)}
                className="w-10 h-6 bg-surface-container-high rounded-full appearance-none relative checked:bg-primary before:w-4 before:h-4 before:rounded-full before:bg-outline before:absolute before:top-1 before:start-1 checked:before:start-5 before:transition-all before:duration-200 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-surface-container rounded-xl border border-outline-variant/60">
              <div className="space-y-0.5">
                <p className="text-sm font-extrabold text-on-surface">{tSettings('allowRegistrations')}</p>
                <p className="text-xs text-on-surface-variant">{tSettings('allowRegistrationsSub')}</p>
              </div>
              <input
                type="checkbox"
                checked={allowRegister}
                onChange={(e) => setAllowRegister(e.target.checked)}
                className="w-10 h-6 bg-surface-container-high rounded-full appearance-none relative checked:bg-primary before:w-4 before:h-4 before:rounded-full before:bg-outline before:absolute before:top-1 before:start-1 checked:before:start-5 before:transition-all before:duration-200 cursor-pointer"
              />
            </div>
          </CardContent>
        </Card>

        {/* Global Multipliers Card */}
        <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-black">{tSettings('gamificationMultipliers')}</CardTitle>
          </CardHeader>
          <CardContent className="p-6 pt-0">
            <div className="max-w-xs space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant">{tSettings('xpMultiplier')}</label>
              <Input
                type="number"
                min={1}
                max={5}
                required
                value={xpMultiplier}
                onChange={(e) => setXpMultiplier(Number(e.target.value))}
              />
            </div>
          </CardContent>
        </Card>

        {/* Backups are made by the database host, not from this page. */}
        <p className="text-xs text-on-surface-variant">
          {isAr
            ? 'النسخ الاحتياطي لقاعدة البيانات يتم من خلال مزود قاعدة البيانات (مثل النسخ اليومي التلقائي).'
            : "Database backups are made by your database host (for example its daily automatic backups)."}
        </p>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="primary" size="md" type="submit" loading={saving}>
            {tSettings('saveSettings')}
          </Button>
        </div>
      </form>
    </div>
  );
}

