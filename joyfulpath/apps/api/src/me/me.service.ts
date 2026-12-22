import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GamificationService } from '../gamification/gamification.service';
import { periodFor } from './periods';

/** What a challenge counts. Stored in Challenge.rules as JSON: { metric, target, ... }. */
export const CHALLENGE_METRICS = [
  'lessons_completed',
  'quizzes_passed',
  'attendance',
  'tasks_submitted',
  'games_played',
  'prayers',
  'reading_days',
  'xp',
] as const;

function parse<T>(json: string | null | undefined, fallback: T): T {
  try {
    return json ? (JSON.parse(json) as T) : fallback;
  } catch {
    return fallback;
  }
}

const ACTIVITY_LABELS: Record<string, [string, string, string]> = {
  // source: [action, English, Arabic]
  attendance: ['xp_earned', 'Attended class', 'حضور الفصل'],
  lesson: ['task_completed', 'Finished a lesson', 'أنهى درساً'],
  lesson_completion: ['task_completed', 'Finished a lesson', 'أنهى درساً'],
  quiz: ['xp_earned', 'Completed a quiz', 'أكمل اختباراً'],
  quiz_attempt: ['xp_earned', 'Completed a quiz', 'أكمل اختباراً'],
  task: ['task_completed', 'Task approved', 'تم قبول مهمة'],
  task_submission: ['task_completed', 'Task approved', 'تم قبول مهمة'],
  game_session: ['xp_earned', 'Played a game', 'لعب لعبة'],
  reading_plan: ['xp_earned', 'Read today’s passage', 'قرأ قراءة اليوم'],
  challenge: ['badge_unlocked', 'Completed a challenge', 'أكمل تحدياً'],
};

@Injectable()
export class MeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  private async user(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        displayName: true,
        totalXp: true,
        totalPoints: true,
        currentStreak: true,
        longestStreak: true,
        currentLevel: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  private async levelInfo(totalXp: number) {
    const levels = await this.prisma.level.findMany({
      orderBy: { minXp: 'asc' },
    });
    if (levels.length === 0) {
      return {
        number: 1,
        title: 'Beginner',
        titleAr: 'مبتدئ',
        minXp: 0,
        maxXp: 1000,
        nextLevel: null,
      };
    }
    let current = levels[0];
    for (const l of levels) if (totalXp >= l.minXp) current = l;
    const next = levels.find((l) => l.minXp > current.minXp) || null;
    return {
      number: current.levelNumber,
      title: current.title,
      titleAr: current.titleAr,
      minXp: current.minXp,
      maxXp: next ? next.minXp : current.maxXp,
      nextLevel: next
        ? {
            number: next.levelNumber,
            title: next.title,
            titleAr: next.titleAr,
            minXp: next.minXp,
          }
        : null,
    };
  }

  async summary(userId: string) {
    const user = await this.user(userId);
    const [level, activities, challenges, earned, totalBadges] =
      await Promise.all([
        this.levelInfo(user.totalXp),
        this.activities(userId, 10),
        this.challenges(userId),
        this.prisma.studentBadge.count({ where: { userId } }),
        this.prisma.badge.count({ where: { isActive: true } }),
      ]);
    return {
      user: { id: user.id, displayName: user.displayName },
      xp: user.totalXp,
      points: user.totalPoints,
      streak: user.currentStreak,
      longestStreak: user.longestStreak,
      level,
      activities,
      challenges,
      badges: { earned, total: totalBadges },
    };
  }

  async activities(userId: string, take = 20) {
    const entries = await this.prisma.xpEntry.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take,
    });
    return entries.map((e) => {
      const [action, en, ar] = ACTIVITY_LABELS[e.source ?? ''] || [
        'xp_earned',
        'Earned XP',
        'حصل على نقاط خبرة',
      ];
      return {
        id: e.id,
        action,
        detail: `${en} (+${e.xpAmount} XP)`,
        detailAr: `${ar} (+${e.xpAmount} XP)`,
        xp: e.xpAmount,
        createdAt: e.createdAt,
      };
    });
  }

  /** Count what a metric measures for this user in [start, end). */
  private async measure(
    metric: string,
    userId: string,
    start: Date,
    end: Date,
  ): Promise<number> {
    const between = { gte: start, lt: end };
    switch (metric) {
      case 'lessons_completed':
        return this.prisma.lessonProgress.count({
          where: { userId, status: 'completed', completedAt: between },
        });
      case 'quizzes_passed':
        return this.prisma.quizAttempt.count({
          where: { studentId: userId, passed: true, completedAt: between },
        });
      case 'attendance':
        return this.prisma.attendance.count({
          where: { userId, status: { in: ['present', 'late'] }, date: between },
        });
      case 'tasks_submitted':
        return this.prisma.taskSubmission.count({
          where: { studentId: userId, submittedAt: between },
        });
      case 'games_played':
        return this.prisma.gameSession.count({
          where: { hostUserId: userId, status: 'completed', endedAt: between },
        });
      case 'prayers':
        return this.prisma.prayerRequest.count({
          where: { studentId: userId, createdAt: between },
        });
      case 'reading_days':
        return this.prisma.xpEntry.count({
          where: { userId, source: 'reading_plan', createdAt: between },
        });
      case 'xp': {
        const agg = await this.prisma.xpEntry.aggregate({
          where: { userId, createdAt: between, source: { not: 'challenge' } },
          _sum: { xpAmount: true },
        });
        return agg._sum.xpAmount || 0;
      }
      default:
        return 0;
    }
  }

  async challenges(userId: string) {
    const now = new Date();
    const list = await this.prisma.challenge.findMany({
      where: {
        isActive: true,
        OR: [{ startAt: null }, { startAt: { lte: now } }],
        AND: [{ OR: [{ endAt: null }, { endAt: { gte: now } }] }],
      },
      orderBy: { createdAt: 'asc' },
    });
    const claims = await this.prisma.xpEntry.findMany({
      where: { userId, source: 'challenge' },
      select: { sourceId: true },
    });
    const claimed = new Set(claims.map((c) => c.sourceId));
    const out = [];
    for (const c of list) {
      const rules = parse<any>(c.rules, {});
      const rewards = parse<any>(c.rewards, {});
      const period = periodFor(c.scope, now, c);
      const target = Math.max(1, Number(rules.target) || 1);
      const current = Math.min(
        target,
        await this.measure(rules.metric, userId, period.start, period.end),
      );
      out.push({
        id: c.id,
        title: c.title,
        titleAr: rules.titleAr || c.title,
        description: rules.description || '',
        descriptionAr: rules.descriptionAr || rules.description || '',
        type: c.scope,
        metric: rules.metric,
        target,
        current,
        xpReward: Number(rewards.xp) || 0,
        pointsReward: Number(rewards.points) || 0,
        isCompleted: current >= target,
        claimed: claimed.has(`${c.id}:${period.key}`),
        endsAt: period.end,
      });
    }
    return out;
  }

  async claimChallenge(userId: string, challengeId: string) {
    const list = await this.challenges(userId);
    const c = list.find((x) => x.id === challengeId);
    if (!c) throw new NotFoundException('Challenge not found or not active');
    if (!c.isCompleted)
      throw new BadRequestException('This challenge is not finished yet');
    if (c.claimed)
      throw new BadRequestException('You already claimed this reward');
    const challenge = await this.prisma.challenge.findUnique({
      where: { id: challengeId },
    });
    const period = periodFor(challenge!.scope, new Date(), challenge!);
    // awardActivity is idempotent per (source, sourceId), so a double click can't pay twice.
    await this.gamification.awardActivity(
      userId,
      'challenge',
      `${challengeId}:${period.key}`,
      c.xpReward,
      c.pointsReward,
    );
    await this.gamification.processXpGain(userId);
    return {
      success: true,
      xpAwarded: c.xpReward,
      pointsAwarded: c.pointsReward,
    };
  }

  async badges(userId: string) {
    const [badges, mine] = await Promise.all([
      this.prisma.badge.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.studentBadge.findMany({ where: { userId } }),
    ]);
    const earnedAt = new Map(mine.map((m) => [m.badgeId, m.earnedAt]));
    return badges.map((b) => ({
      id: b.id,
      name: b.name,
      nameAr: b.nameAr,
      description: b.description,
      descriptionAr: b.descriptionAr,
      iconUrl: b.iconUrl,
      category: b.category,
      rarity: b.rarity,
      xpBonus: b.xpBonus,
      earned: earnedAt.has(b.id),
      earnedAt: earnedAt.get(b.id) || null,
    }));
  }

  async journey(userId: string) {
    const [plans, progress, verses] = await Promise.all([
      this.prisma.readingPlan.findMany({ orderBy: { createdAt: 'desc' } }),
      this.prisma.readingPlanProgress.findMany({ where: { userId } }),
      this.prisma.memoryVerse.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const byPlan = new Map(progress.map((p) => [p.planId, p]));
    return {
      readingPlans: plans.map((p) => {
        const days = parse<{ day: number; verse: string }[]>(p.content, []);
        const prog = byPlan.get(p.id);
        const done = new Set<number>(
          parse<any>(prog?.progress, {}).completedDays || [],
        );
        return {
          id: p.id,
          title: p.title,
          description: p.description,
          durationDays: p.durationDays,
          streak: prog?.streak || 0,
          completedDays: done.size,
          chapters: days.map((d) => ({
            day: d.day,
            reference: d.verse,
            read: done.has(d.day),
          })),
        };
      }),
      memorizedVerses: verses.map((v) => ({
        id: v.id,
        reference: v.reference,
        text: v.verseText,
        isMastered: v.isMemorized,
        progress: v.isMemorized ? 100 : 0,
      })),
    };
  }

  async addVerse(userId: string, body: { reference?: string; text?: string }) {
    const reference = body?.reference?.trim();
    const verseText = body?.text?.trim();
    if (!reference || !verseText)
      throw new BadRequestException('reference and text are required');
    return this.prisma.memoryVerse.create({
      data: { userId, reference, verseText },
    });
  }

  async updateVerse(
    userId: string,
    id: string,
    body: { isMastered?: boolean },
  ) {
    const verse = await this.prisma.memoryVerse.findFirst({
      where: { id, userId },
    });
    if (!verse) throw new NotFoundException('Verse not found');
    return this.prisma.memoryVerse.update({
      where: { id },
      data: { isMemorized: !!body?.isMastered },
    });
  }

  async removeVerse(userId: string, id: string) {
    const deleted = await this.prisma.memoryVerse.deleteMany({
      where: { id, userId },
    });
    if (deleted.count === 0) throw new NotFoundException('Verse not found');
    return { success: true };
  }
}
