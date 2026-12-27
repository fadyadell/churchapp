'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Input, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui';
import { useNotificationStore } from '@/stores/notifications.store';

export default function ChangePasswordPage() {
  const tCommon = useTranslations('common');
  const tPage = useTranslations('authPages');
  const router = useRouter();
  const addToast = useNotificationStore((state) => state.addToast);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      addToast(tPage('password.minLength'), 'error');
      return;
    }
    if (password !== confirmPassword) {
      addToast(tPage('password.mismatch'), 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || tPage('password.updateFailed'));
      }

      // Set our cookie to bypass the first-login check
      document.cookie = 'HAS_CHANGED_PASSWORD=true; path=/; max-age=31536000';

      addToast(tPage('password.updated'), 'success');
      
      // Redirect to root, middleware will route to correct dashboard
      router.refresh();
      router.push('/');
    } catch (err: any) {
      addToast(err.message || tCommon('error'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto relative py-12">
      <Card variant="elevated" className="overflow-hidden border border-outline-variant bg-surface-container-lowest/90 backdrop-blur-md shadow-elevated">
        <div className="h-2 bg-gradient-to-r from-primary via-primary-container to-secondary-container" />
        
        <CardHeader className="text-center pt-8 pb-4">
          <CardTitle className="text-2xl font-extrabold tracking-tight text-on-surface">
            {tPage('change.title')}
          </CardTitle>
          <CardDescription className="text-sm font-medium text-on-surface-variant/80 mt-1.5 px-4 text-error font-bold">
            {tPage('change.subtitle')}
          </CardDescription>
        </CardHeader>

        <CardContent className="p-6 pt-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label={tPage('password.newPassword')}
              type="password"
              placeholder="••••••••"
              icon="lock"
              disabled={loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              showPasswordToggle
              required
            />

            <Input
              label={tPage('password.confirmNewPassword')}
              type="password"
              placeholder="••••••••"
              icon="lock"
              disabled={loading}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              showPasswordToggle
              required
            />

            <Button
              type="submit"
              variant="primary"
              fullWidth
              size="lg"
              loading={loading}
              className="mt-6"
            >
              {tPage('change.submit')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
