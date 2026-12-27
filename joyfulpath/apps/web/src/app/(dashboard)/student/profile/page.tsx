'use client';

import { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle, Button, Input } from '@/components/ui';
import { useUser, refreshUser } from '@/hooks/useUser';
import { useMeSummary } from '@/hooks/useApiData';
import { apiClient } from '@/lib/apiClient';
import { useNotificationStore } from '@/stores/notifications.store';

// The server rejects shorter passwords (apps/api/src/common/security/passwords.ts).
const MIN_PASSWORD_LENGTH = 8;

export default function StudentProfile() {
  const { profile } = useUser();
  const { data: summary } = useMeSummary();
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tAuth = useTranslations('auth');
  const tProfile = useTranslations('profile');
  const tGamification = useTranslations('gamification');
  const t = useTranslations('studentPages.profile');
  const isAr = useLocale() === 'ar';
  const addToast = useNotificationStore((s) => s.addToast);

  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    if (profile) setName(profile.display_name || '');
  }, [profile]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !name.trim()) return;
    setSaving(true);
    try {
      await apiClient.patch(`/users/${profile.id}`, { displayName: name.trim() });
      await refreshUser();
      addToast(t('profileSaved'), 'success');
    } catch (err: any) {
      addToast(err?.message || tCommon('error'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      addToast(t('fillAllPassword'), 'error');
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      addToast(t('passwordTooShort', { min: MIN_PASSWORD_LENGTH }), 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      addToast(t('passwordMismatch'), 'error');
      return;
    }
    setChanging(true);
    try {
      await apiClient.post('/auth/change-password', { currentPassword, password: newPassword });
      addToast(t('passwordChanged'), 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      addToast(err?.message || tCommon('error'), 'error');
    } finally {
      setChanging(false);
    }
  };

  const levelNum = summary?.level.number;
  const levelTitle = summary ? (isAr ? summary.level.titleAr : summary.level.title) || summary.level.title : '';

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out] max-w-4xl">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">{tNav('profile')}</h1>
        <p className="text-on-surface-variant text-sm md:text-base">{t('description')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Info Card */}
        <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm md:col-span-1 flex flex-col items-center justify-center p-6 text-center select-none">
          <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center border border-outline-variant mb-4">
            <span className="material-symbols-outlined text-[48px] text-primary">person</span>
          </div>
          <div className="space-y-1 w-full">
            <h3 className="text-lg font-black text-on-surface truncate">{profile?.display_name || ''}</h3>
            {profile?.username && (
              <p className="text-xs font-bold text-outline" dir="ltr">
                @{profile.username}
              </p>
            )}
            {levelNum !== undefined && (
              <p className="text-xs font-black uppercase text-secondary mt-1">
                {levelTitle ? t('levelWithTitle', { level: levelNum, title: levelTitle }) : t('level', { level: levelNum })}
              </p>
            )}
          </div>

          <div className="w-full border-t border-outline-variant/60 mt-6 pt-4 flex justify-around text-center">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-on-surface-variant">{tGamification('xp')}</p>
              <p className="text-sm font-black text-primary">{summary?.xp ?? profile?.total_xp ?? 0}</p>
            </div>
            <div className="w-[1px] h-6 bg-outline-variant/60" />
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-on-surface-variant">{tGamification('points')}</p>
              <p className="text-sm font-black text-secondary">{summary?.points ?? profile?.total_points ?? 0}</p>
            </div>
          </div>
        </Card>

        <div className="md:col-span-2 space-y-6">
          {/* Edit Info Form */}
          <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-black">{t('detailsTitle')}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-on-surface-variant">{tAuth('username')}</label>
                    <Input value={profile?.username || ''} readOnly disabled dir="ltr" />
                    <p className="text-[10px] text-on-surface-variant">{t('usernameHint')}</p>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-on-surface-variant">{tProfile('displayName')}</label>
                    <Input required value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button variant="primary" size="sm" type="submit" disabled={saving || !profile || !name.trim()}>
                    {saving ? t('saving') : tCommon('save')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Change Password Form */}
          <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-black">{t('changePassword')}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-on-surface-variant">{t('currentPassword')}</label>
                    <Input
                      type="password"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-on-surface-variant">{t('newPassword')}</label>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-on-surface-variant">{t('confirmPassword')}</label>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                </div>
                <p className="text-[11px] text-on-surface-variant">{t('passwordHint', { min: MIN_PASSWORD_LENGTH })}</p>

                <div className="flex justify-end pt-2">
                  <Button variant="secondary" size="sm" type="submit" disabled={changing}>
                    {changing ? t('saving') : t('changePasswordBtn')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
