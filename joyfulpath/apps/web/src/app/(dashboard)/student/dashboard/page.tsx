'use client';

import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, ProgressBar, Button, PageTransition, StatCard, StaggerContainer, StaggerItem } from '@/components/ui';
import { useMeSummary } from '@/hooks/useApiData';

export default function StudentDashboard() {
  const t = useTranslations('dashboard');
  const locale = useLocale();
  const isAr = locale === 'ar';
  const tCommon = useTranslations('common');
  const tGamification = useTranslations('gamification');
  const t2 = useTranslations('studentPages.dashboard');


  const { data: summary, loading, error } = useMeSummary();
  const xp = summary?.xp ?? 0;
  const points = summary?.points ?? 0;
  const streak = summary?.streak ?? 0;
  const challenges = summary?.challenges ?? [];
  const activities = summary?.activities ?? [];

  const currentXP = xp;
  const currentLevelNum = summary?.level.number ?? 1;
  const currentLevelTitle =
    (isAr ? summary?.level.titleAr : summary?.level.title) || summary?.level.title || '';

  // XP bounds come from the levels stored on the server
  const minXp = summary?.level.minXp ?? 0;
  const maxXp = summary?.level.maxXp ?? 0;
  const xpInLevel = currentXP - minXp;
  const levelRange = maxXp - minXp;
  const progressPct = levelRange > 0 ? Math.min(100, Math.max(0, (xpInLevel / levelRange) * 100)) : 100;
  const xpNeeded = Math.max(0, maxXp - currentXP);

  // Active Daily Challenge for preview
  const activeDaily = challenges.find((c) => c.type === 'daily' && !c.claimed);

  if (loading && !summary) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-on-surface-variant text-sm font-bold">
        {tCommon('loading')}
      </div>
    );
  }

  return (
    <PageTransition className="space-y-6">
      {error && (
        <div className="rounded-xl border border-error/40 bg-error/5 p-3 text-sm text-error font-bold">{error}</div>
      )}
      {/* Welcome Banner: text and picture sit in separate columns so they never overlap */}
      <div className="relative rounded-3xl overflow-hidden text-on-primary shadow-2xl select-none border border-secondary/30 bg-gradient-to-br from-primary via-primary-container to-secondary">
        <div className="absolute inset-0 bg-coptic-pattern opacity-10 mix-blend-overlay pointer-events-none" />
        <div className="relative z-10 flex items-stretch">
          <div className="flex-1 min-w-0 p-8 md:p-10 space-y-4">
            <h1 className="text-2xl md:text-3xl font-extrabold">
              {summary?.level.nextLevel === null
                ? t2('maxLevelTitle')
                : t('welcomeMessage', { xpNeeded, nextLevel: summary?.level.nextLevel?.number ?? currentLevelNum + 1 })}
            </h1>
            <p className="text-sm md:text-base font-medium opacity-90 max-w-xl">{t2('bannerSubtitle')}</p>
          </div>
          <div className="relative hidden md:block shrink-0 w-56 lg:w-72 xl:w-80 opacity-90 mix-blend-luminosity hover:mix-blend-normal transition-all duration-700">
            <Image
              src="/images/welcome-illustration.png"
              alt={t2('bannerImageAlt')}
              fill
              priority={true}
              sizes="(max-width: 1024px) 224px, 320px"
              className="object-cover"
              style={{
                WebkitMaskImage: `linear-gradient(to ${isAr ? 'left' : 'right'}, transparent, black 40%)`,
                maskImage: `linear-gradient(to ${isAr ? 'left' : 'right'}, transparent, black 40%)`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Stats Summary Grid */}
      <StaggerContainer className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StaggerItem>
          <StatCard
            icon="local_fire_department"
            label={t('streak')}
            value={`${streak} ${t('days')}`}
            iconColor="text-orange-500 bg-orange-100 glow-gold"
          />
        </StaggerItem>

        <StaggerItem>
          <StatCard
            icon="stars"
            label={t('totalPoints')}
            value={`${points} ${tGamification('points')}`}
            iconColor="text-secondary bg-secondary/10"
          />
        </StaggerItem>

        <StaggerItem>
          <StatCard
            icon="award_star"
            label={t('level')}
            value={currentLevelTitle}
            iconColor="text-primary bg-primary/10"
          />
        </StaggerItem>
      </StaggerContainer>

      {/* Gamification Level Progress Meter */}
      <Card variant="default" className="border border-secondary/30 bg-surface-container-lowest shadow-sm overflow-hidden relative glow-gold">
        <div className="absolute inset-0 bg-coptic-pattern opacity-[0.05] pointer-events-none" />
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-bold text-on-surface">
              {tGamification('levelUp')}
            </CardTitle>
            <span className="text-xs font-bold text-on-surface-variant">
              <span dir="ltr" className="inline-block">
                {maxXp > 0 ? `${currentXP} / ${maxXp}` : currentXP}
              </span>{' '}
              {tGamification('xp')}
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-6 pt-0 space-y-3">
          <ProgressBar value={progressPct} size="lg" />
          <div className="flex justify-between text-xs font-bold text-on-surface-variant/80">
            <span>{t2('currentLevel', { level: currentLevelNum })}</span>
            {summary?.level.nextLevel !== null && (
              <span>{t2('nextLevel', { level: summary?.level.nextLevel?.number ?? currentLevelNum + 1 })}</span>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="coptic-divider my-8" />

      {/* Quick Action Navigation Panels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
        {/* Lesson panel */}
        <Card variant="interactive" className="border-2 border-secondary/20 bg-surface-container-lowest hover:-translate-y-1 transition-all flex flex-col justify-between btn-tactile group">
          <CardContent className="p-5 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center badge-icon">
              <span className="material-symbols-outlined text-[24px] text-primary">menu_book</span>
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-on-surface">{t('exploreLessons')}</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {t('exploreLessonsDesc')}
              </p>
            </div>
          </CardContent>
          <div className="p-5 pt-0">
            <Link href="/student/lessons">
              <Button variant="primary" fullWidth size="sm" className="btn-tactile">
                {t('openLessons')}
              </Button>
            </Link>
          </div>
        </Card>

        {/* Tasks Panel */}
        <Card variant="interactive" className="border-2 border-secondary/20 bg-surface-container-lowest hover:-translate-y-1 transition-all flex flex-col justify-between btn-tactile group">
          <CardContent className="p-5 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-100 flex items-center justify-center text-orange-600 badge-icon">
              <span className="material-symbols-outlined text-[28px]">task</span>
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-on-surface">{t('myTasks')}</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {t('myTasksDesc')}
              </p>
            </div>
          </CardContent>
          <div className="p-5 pt-0">
            <Link href="/student/tasks">
              <Button variant="outline" fullWidth size="sm" className="border-orange-200 text-orange-700 hover:bg-orange-50 btn-tactile">
                {t('viewTasks')}
              </Button>
            </Link>
          </div>
        </Card>

        {/* Reading Plan */}
        <Card variant="interactive" className="border-2 border-secondary/20 bg-surface-container-lowest hover:-translate-y-1 transition-all flex flex-col justify-between btn-tactile group">
          <CardContent className="p-5 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 flex items-center justify-center text-purple-600 badge-icon">
              <span className="material-symbols-outlined text-[28px]">auto_stories</span>
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-on-surface">{t('readingPlan')}</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {t('readingPlanDesc')}
              </p>
            </div>
          </CardContent>
          <div className="p-5 pt-0">
            <Link href="/student/reading">
              <Button variant="outline" fullWidth size="sm" className="border-purple-200 text-purple-700 hover:bg-purple-50 btn-tactile">
                {t('openPlan')}
              </Button>
            </Link>
          </div>
        </Card>

        {/* Rewards Panel */}
        <Card variant="interactive" className="border-2 border-secondary/20 bg-surface-container-lowest hover:-translate-y-1 transition-all flex flex-col justify-between btn-tactile group">
          <CardContent className="p-5 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-yellow-100 flex items-center justify-center text-yellow-600 badge-icon">
              <span className="material-symbols-outlined text-[28px]">stars</span>
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-on-surface">{t('rewards')}</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {t('rewardsDesc')}
              </p>
            </div>
          </CardContent>
          <div className="p-5 pt-0">
            <Link href="/student/store">
              <Button variant="outline" fullWidth size="sm" className="border-yellow-200 text-yellow-700 hover:bg-yellow-50 btn-tactile">
                {t('viewRewards')}
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      <div className="coptic-divider my-8" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative z-10">
        {/* Daily Challenge Card (Left 1 col) */}
        <div className="lg:col-span-1 space-y-4">
          <h2 className="text-lg font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-orange-500" style={{ fontVariationSettings: "'FILL' 1" }}>
              explore
            </span>
            {t('activeChallenge')}
          </h2>
          
          {activeDaily ? (
            <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
              <CardContent className="p-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-on-surface">{isAr ? activeDaily.titleAr : activeDaily.title}</h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed font-medium">{isAr ? activeDaily.descriptionAr : activeDaily.description}</p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold text-on-surface-variant">
                    <span>{t('progress')}</span>
                    <span dir="ltr">{activeDaily.current} / {activeDaily.target}</span>
                  </div>
                  <ProgressBar value={(activeDaily.current / activeDaily.target) * 100} size="sm" />
                </div>
                
                <Link href="/student/challenges" className="block pt-2">
                  <Button variant="outline" fullWidth size="sm" className="text-xs h-9">
                    {t('viewAllChallenges')}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
              <CardContent className="p-5 text-center space-y-2">
                <span className="material-symbols-outlined text-[36px] text-success">check_circle</span>
                <h3 className="text-sm font-extrabold text-on-surface">{t('dailyComplete')}</h3>
                <p className="text-xs text-on-surface-variant">{t('dailyCompleteDesc')}</p>
                <Link href="/student/challenges" className="block pt-2">
                  <Button variant="outline" fullWidth size="sm" className="text-xs h-9">
                    {t('viewWeeklySeasonal')}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Activity Feed (Right 2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">history</span>
            {t('recentActivity')}
          </h2>

          <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
            <CardContent className="p-0">
              <div className="divide-y divide-outline-variant/60">
                {activities.length === 0 && (
                  <p className="p-4 text-xs text-on-surface-variant font-medium">
                    {t2('noActivity')}
                  </p>
                )}
                {activities.slice(0, 4).map((activity) => {
                  const detail = isAr ? activity.detailAr : activity.detail;
                  
                  // Icon picking
                  let icon = 'insights';
                  let iconColor = 'text-primary bg-primary/10';
                  if (activity.action === 'task_completed') {
                    icon = 'task_alt';
                    iconColor = 'text-success bg-success/10';
                  } else if (activity.action === 'badge_unlocked') {
                    icon = 'military_tech';
                    iconColor = 'text-yellow-600 bg-yellow-50';
                  } else if (activity.action === 'level_gained') {
                    icon = 'award_star';
                    iconColor = 'text-purple-600 bg-purple-50';
                  }

                  return (
                    <div key={activity.id} className="p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${iconColor}`}>
                          <span className="material-symbols-outlined text-[18px]">{icon}</span>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-on-surface">{detail}</p>
                          <p suppressHydrationWarning className="text-[10px] text-on-surface-variant font-medium">
                            {new Date(activity.createdAt).toLocaleDateString(locale)}
                          </p>
                        </div>
                      </div>
                      <span suppressHydrationWarning className="text-[10px] text-outline font-bold">
                        {new Date(activity.createdAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
}

