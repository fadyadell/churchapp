'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Avatar } from '@/components/ui';
import { useUser, refreshUser } from '@/hooks/useUser';
import { apiClient } from '@/lib/apiClient';
import { NoChildren, useParentChildren } from '@/components/parent/ChildPicker';
import { useNotificationStore } from '@/stores/notifications.store';

export default function ParentProfile() {
  const { profile } = useUser();
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tProfile = useTranslations('profile');
  const t = useTranslations('parentPages.profile');
  const addToast = useNotificationStore(s => s.addToast);

  const user = profile;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [saving, setSaving] = useState(false);

  // Fill the form once the account has loaded.
  useEffect(() => {
    if (user) {
      setName(user.display_name || '');
      setEmail(user.email || '');
    }
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await apiClient.patch(`/users/${user.id}`, { displayName: name.trim(), email: email.trim() || null });
      await refreshUser();
      addToast(tProfile('profileUpdateSuccess'), 'success');
    } catch (err: any) {
      addToast(err?.message || tCommon('error'), 'error');
    } finally {
      setSaving(false);
    }
  };

  // Parents sign in with a password, so this section changes the password.
  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPin || !newPin || !confirmPin) {
      addToast(t('fillAll'), 'error');
      return;
    }
    if (newPin.length < 8) {
      addToast(t('tooShort'), 'error');
      return;
    }
    if (newPin !== confirmPin) {
      addToast(t('notMatch'), 'error');
      return;
    }
    try {
      await apiClient.post('/auth/change-password', { currentPassword: currentPin, password: newPin });
      addToast(t('changed'), 'success');
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
    } catch (err: any) {
      addToast(err?.message || tCommon('error'), 'error');
    }
  };

  const { children: linked, loading: childrenLoading } = useParentChildren();
  const children = linked.map((c) => ({ name: c.displayName, level: c.level.number, xp: c.totalXp, streak: c.currentStreak }));

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out] max-w-4xl">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">
          {tNav('profile')}
        </h1>
        <p className="text-on-surface-variant text-sm">
          {t('description')}
        </p>
      </div>

      {/* Profile Card */}
      <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center gap-4 mb-6">
            <Avatar name={name} size="lg" className="border-2 border-primary" />
            <div>
              <h2 className="text-xl font-extrabold text-on-surface">{name}</h2>
              <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                {t('parentRole')}
              </p>
            </div>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface-variant">{tProfile('displayName')}</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface-variant">{t('email')}</label>
                <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
              </div>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" size="sm" type="submit" loading={saving}>{tCommon('save')}</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Linked Children */}
      <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-black flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>family_restroom</span>
            {t('linkedChildren')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-outline-variant/60">
            {!childrenLoading && children.length === 0 && (
              <div className="px-6 py-4">
                <NoChildren />
              </div>
            )}
            {children?.map((child, i) => (
              <div key={i} className="flex items-center justify-between px-6 py-4">
                <div className="flex items-center gap-3">
                  <Avatar name={child.name} size="sm" className="border border-outline-variant" />
                  <div>
                    <p className="text-sm font-bold text-on-surface">{child.name}</p>
                    <p className="text-[10px] font-bold text-on-surface-variant">
                      {t('childLine', { level: child.level, xp: child.xp, streak: child.streak })}
                    </p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[18px] text-tertiary" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Change PIN */}
      <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-black">{t('changePassword')}</CardTitle>
        </CardHeader>
        <CardContent className="p-6 pt-0">
          <form onSubmit={handleChangePin} className="space-y-4 max-w-sm">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant">{t('currentPassword')}</label>
              <Input type="password" value={currentPin} onChange={(e) => setCurrentPin(e.target.value)} placeholder="••••••••" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant">{t('newPassword')}</label>
              <Input type="password" value={newPin} onChange={(e) => setNewPin(e.target.value)} placeholder="••••••••" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant">{t('confirmPassword')}</label>
              <Input type="password" value={confirmPin} onChange={(e) => setConfirmPin(e.target.value)} placeholder="••••••••" />
            </div>
            <Button variant="secondary" size="sm" type="submit">{t('changePassword')}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

