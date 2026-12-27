'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button, Input, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const tPage = useTranslations('authPages');
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
  };


  return (
    <div className="w-full max-w-md mx-auto relative py-12">
      <Card variant="elevated" className="overflow-hidden border border-outline-variant bg-surface-container-lowest/90 backdrop-blur-md shadow-elevated">
        <div className="h-2 bg-gradient-to-r from-primary via-primary-container to-secondary-container" />
        
        <CardHeader className="text-center pt-8 pb-4">
          <CardTitle className="text-2xl font-extrabold tracking-tight text-on-surface">
            {tPage('forgot.title')}
          </CardTitle>
          <CardDescription className="text-sm font-medium text-on-surface-variant/80 mt-1.5">
            {tPage('forgot.subtitle')}
          </CardDescription>
        </CardHeader>

        <CardContent className="p-6 pt-4 text-center space-y-6">
          <div className="bg-surface-container rounded-xl p-6 text-on-surface">
            <span className="material-symbols-outlined text-4xl text-secondary mb-3">contact_support</span>
            <p className="text-sm font-semibold leading-relaxed">
              {tPage('forgot.contactAdmin')}
            </p>
          </div>

          <Link href="/login" className="block w-full mt-6">
            <Button
              variant="outline"
              fullWidth
              size="lg"
            >
              {tPage('forgot.backToSignIn')}
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
