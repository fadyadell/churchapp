'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Button, Input, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui';
import { useNotificationStore } from '@/stores/notifications.store';

export default function ResetPasswordPage() {
  const tCommon = useTranslations('common');
  const tPage = useTranslations('authPages');
  const router = useRouter();
  const addToast = useNotificationStore((state) => state.addToast);
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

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
      if (!token) {
        addToast(tPage('reset.invalidToken'), 'error');
        setLoading(false);
        return;
      }

      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || tPage('reset.failed'));
      }

      addToast(tPage('password.updated'), 'success');
      router.push('/login');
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
            {tPage('reset.title')}
          </CardTitle>
          <CardDescription className="text-sm font-medium text-on-surface-variant/80 mt-1.5">
            {tPage('reset.subtitle')}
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
              {tPage('reset.submit')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
