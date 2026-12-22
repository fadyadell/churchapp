import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GamificationService } from '../gamification/gamification.service';

/** XP and points for finishing each built-in game, and how many rewarded plays per day. */
export const GAME_REWARDS: Record<string, { xp: number; points: number }> = {
  verse_builder: { xp: 20, points: 5 },
  memory_match: { xp: 25, points: 5 },
  guess_saint: { xp: 15, points: 3 },
};
export const REWARDED_PLAYS_PER_DAY = 3;

@Injectable()
export class GamesService {
  constructor(
    private prisma: PrismaService,
    private gamificationService: GamificationService,
  ) {}

  async startSession(userId: string, gameType: string) {
    const session = await this.prisma.gameSession.create({
      data: {
        gameType,
        hostUserId: userId,
        startedAt: new Date(),
        status: 'active',
        state: '{}',
      },
    });

    const progress = await this.prisma.gameProgress.create({
      data: {
        sessionId: session.id,
        userId,
        checkpoint: '{}',
        score: 0,
      },
    });

    return { session, progress };
  }

  async updateProgress(
    sessionId: string,
    userId: string,
    score: number,
    checkpoint: string,
  ) {
    const progress = await this.prisma.gameProgress.findFirst({
      where: { sessionId, userId },
    });

    if (!progress) throw new NotFoundException('Game progress not found');

    // Basic server-side validation logic
    if (score < 0 || score > 10000) {
      throw new BadRequestException('Invalid score reported');
    }

    return this.prisma.gameProgress.update({
      where: { id: progress.id },
      data: { score, checkpoint },
    });
  }

  async endSession(sessionId: string, userId: string, finalScore: number) {
    const session = await this.prisma.gameSession.findUnique({
      where: { id: sessionId },
    });

    if (!session || session.status !== 'active') {
      throw new NotFoundException('Active game session not found');
    }

    const progress = await this.updateProgress(
      sessionId,
      userId,
      finalScore,
      '{}',
    );

    await this.prisma.gameSession.update({
      where: { id: sessionId },
      data: { status: 'completed', endedAt: new Date(), score: finalScore },
    });

    // Award XP based on final score idempotently tied to the session
    const xpAwarded = Math.floor(finalScore / 10);
    const pointsAwarded = Math.floor(finalScore / 50);

    await this.gamificationService.awardActivity(
      userId,
      'game_session',
      sessionId,
      xpAwarded,
      pointsAwarded,
    );
    await this.gamificationService.processXpGain(userId);

    return { session, progress, xpAwarded, pointsAwarded };
  }

  /** A student finished one of the built-in games. Rewards are fixed per game and capped per day. */
  async complete(userId: string, gameType: string, score?: number) {
    const reward = GAME_REWARDS[gameType];
    if (!reward) throw new BadRequestException('Unknown game');
    const now = new Date();
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const playsToday = await this.prisma.gameSession.count({
      where: {
        hostUserId: userId,
        gameType,
        status: 'completed',
        endedAt: { gte: startOfDay },
      },
    });
    const session = await this.prisma.gameSession.create({
      data: {
        gameType,
        hostUserId: userId,
        status: 'completed',
        state: '{}',
        startedAt: now,
        endedAt: now,
        score: Math.max(0, Math.min(10000, Math.round(Number(score) || 0))),
      },
    });
    const rewarded = playsToday < REWARDED_PLAYS_PER_DAY;
    if (rewarded) {
      await this.gamificationService.awardActivity(
        userId,
        'game_session',
        session.id,
        reward.xp,
        reward.points,
      );
      await this.gamificationService.processXpGain(userId);
    }
    return {
      success: true,
      xpAwarded: rewarded ? reward.xp : 0,
      pointsAwarded: rewarded ? reward.points : 0,
      playsLeftToday: Math.max(0, REWARDED_PLAYS_PER_DAY - playsToday - 1),
    };
  }
}
