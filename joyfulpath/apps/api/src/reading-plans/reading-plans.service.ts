import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProgressDto } from './dto/update-progress.dto';

import { GamificationService } from '../gamification/gamification.service';

@Injectable()
export class ReadingPlansService {
  constructor(
    private prisma: PrismaService,
    private gamificationService: GamificationService,
  ) {}

  async getActivePlan() {
    // Return the first available reading plan for demo purposes
    const plan = await this.prisma.readingPlan.findFirst({
      orderBy: { createdAt: 'desc' },
    });

    if (!plan) {
      // Auto-create a mock plan if none exists to ensure frontend doesn't break
      return this.prisma.readingPlan.create({
        data: {
          title: '365 Days in the Bible',
          description: 'A comprehensive journey through the scriptures.',
          durationDays: 365,
          content: JSON.stringify([
            { day: 1, verse: 'Genesis 1:1-31' },
            { day: 2, verse: 'Genesis 2:1-25' },
          ]),
        },
      });
    }

    return plan;
  }

  async getProgress(planId: string, userId: string) {
    const progress = await this.prisma.readingPlanProgress.findUnique({
      where: { userId_planId: { userId, planId } },
    });

    if (!progress) {
      return this.prisma.readingPlanProgress.create({
        data: {
          userId,
          planId,
          progress: '{}',
          streak: 0,
        },
      });
    }

    return progress;
  }

  /**
   * Mark one day of a plan as read (or not). The server keeps the list of read days and the
   * streak, and gives reading XP once per calendar day.
   * Older clients may still send { progress, completedToday }; that is accepted too.
   */
  async updateProgress(
    planId: string,
    updateProgressDto: UpdateProgressDto,
    userId: string,
  ) {
    const plan = await this.prisma.readingPlan.findUnique({
      where: { id: planId },
    });
    if (!plan) throw new NotFoundException('Reading plan not found');

    let progress = await this.prisma.readingPlanProgress.findUnique({
      where: { userId_planId: { userId, planId } },
    });
    if (!progress) {
      progress = await this.prisma.readingPlanProgress.create({
        data: { userId, planId, progress: '{}', streak: 0 },
      });
    }

    let state: { completedDays?: number[]; lastReadDate?: string } = {};
    try {
      state = JSON.parse(progress.progress || '{}');
    } catch {
      state = {};
    }
    const days = new Set<number>(
      Array.isArray(state.completedDays) ? state.completedDays : [],
    );

    let readNow = false;
    if (typeof updateProgressDto.day === 'number') {
      const day = Math.floor(updateProgressDto.day);
      if (day < 1 || day > plan.durationDays)
        throw new BadRequestException('That day is not in this plan');
      if (updateProgressDto.read === false) days.delete(day);
      else {
        days.add(day);
        readNow = true;
      }
    } else if (updateProgressDto.completedToday) {
      readNow = true;
    }

    const today = new Date();
    const key = (d: Date) =>
      `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const yesterday = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - 1,
    );
    let streak = progress.streak;
    if (readNow && state.lastReadDate !== key(today)) {
      streak = state.lastReadDate === key(yesterday) ? streak + 1 : 1;
      state.lastReadDate = key(today);
      await this.gamificationService.awardActivity(
        userId,
        'reading_plan',
        `${planId}_${today.toISOString().split('T')[0]}`,
        10,
        0,
      );
      await this.gamificationService.processXpGain(userId);
    }
    state.completedDays = [...days].sort((a, b) => a - b);

    return this.prisma.readingPlanProgress.update({
      where: { id: progress.id },
      data: { progress: JSON.stringify(state), streak },
    });
  }

  list() {
    return this.prisma.readingPlan.findMany({ orderBy: { createdAt: 'desc' } });
  }

  create(data: {
    title: string;
    description: string | null;
    durationDays: number;
    content: string;
  }) {
    return this.prisma.readingPlan.create({ data });
  }

  async remove(id: string) {
    const [, deleted] = await this.prisma.$transaction([
      this.prisma.readingPlanProgress.deleteMany({ where: { planId: id } }),
      this.prisma.readingPlan.deleteMany({ where: { id } }),
    ]);
    if (deleted.count === 0)
      throw new NotFoundException('Reading plan not found');
    return { success: true };
  }
}
