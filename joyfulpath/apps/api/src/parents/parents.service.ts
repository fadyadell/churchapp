import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { getChildIdsForParent } from '../common/security/family-access';
import { instructorClassIds } from '../users/users.service';

@Injectable()
export class ParentsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Staff may look at any student; a parent only at their own children. */
  private async assertCanSee(
    childId: string,
    user: { userId: string; role: string },
  ) {
    if (!childId) throw new NotFoundException('Choose a child');
    if (['admin', 'priest'].includes(user.role)) return;
    if (user.role === 'instructor') {
      const classIds = await instructorClassIds(this.prisma, user.userId);
      const member = await this.prisma.classMember.findFirst({
        where: { userId: childId, classId: { in: classIds } },
      });
      if (member) return;
      throw new ForbiddenException('This student is not in your classes');
    }
    if (user.role !== 'parent') throw new ForbiddenException();
    const childIds = await getChildIdsForParent(this.prisma, user.userId);
    if (!childIds.includes(childId)) {
      throw new ForbiddenException(
        "You can only see your own children's records",
      );
    }
  }

  private async profile(childId: string) {
    const child = await this.prisma.user.findUnique({
      where: { id: childId },
      select: {
        id: true,
        username: true,
        displayName: true,
        firstName: true,
        lastName: true,
        avatarUrl: true,
        totalXp: true,
        totalPoints: true,
        currentStreak: true,
        schoolYear: true,
        phone: true,
        classMembers: {
          where: { role: 'student' },
          select: { class: { select: { id: true, name: true } } },
        },
        family: {
          select: {
            name: true,
            father: { select: { id: true, displayName: true, phone: true } },
            mother: { select: { id: true, displayName: true, phone: true } },
          },
        },
      },
    });
    if (!child) throw new NotFoundException('Child not found');
    const { classMembers, ...rest } = child;
    return { ...rest, classes: classMembers.map((m) => m.class) };
  }

  async children(user: { userId: string; role: string }) {
    const ids =
      user.role === 'parent'
        ? await getChildIdsForParent(this.prisma, user.userId)
        : [];
    const [children, levels, pending] = await Promise.all([
      this.prisma.user.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
          displayName: true,
          firstName: true,
          lastName: true,
          avatarUrl: true,
          totalXp: true,
          totalPoints: true,
          currentStreak: true,
          schoolYear: true,
          _count: { select: { studentBadges: true } },
        },
        orderBy: { firstName: 'asc' },
      }),
      this.prisma.level.findMany({ orderBy: { minXp: 'asc' } }),
      this.prisma.rewardRedemption.groupBy({
        by: ['userId'],
        where: { userId: { in: ids }, status: 'pending' },
        _count: { _all: true },
      }),
    ]);
    const pendingBy = new Map(pending.map((p) => [p.userId, p._count._all]));
    return {
      children: children.map(({ _count, ...c }) => {
        let current = levels[0];
        for (const l of levels) if (c.totalXp >= l.minXp) current = l;
        const next = current
          ? levels.find((l) => l.minXp > current.minXp)
          : undefined;
        return {
          ...c,
          badges: _count.studentBadges,
          rewardsPending: pendingBy.get(c.id) || 0,
          level: current
            ? {
                number: current.levelNumber,
                title: current.title,
                titleAr: current.titleAr,
                minXp: current.minXp,
                maxXp: next ? next.minXp : current.maxXp,
              }
            : {
                number: 1,
                title: 'Beginner',
                titleAr: 'مبتدئ',
                minXp: 0,
                maxXp: 1000,
              },
        };
      }),
    };
  }

  /** Quiz scores and reviewed tasks: what a parent would call grades. */
  async grades(childId: string, user: { userId: string; role: string }) {
    await this.assertCanSee(childId, user);
    const [profile, quizzes, tasks] = await Promise.all([
      this.profile(childId),
      this.prisma.quizAttempt.findMany({
        where: { studentId: childId },
        include: {
          quiz: { select: { id: true, title: true, passingScore: true } },
        },
        orderBy: { completedAt: 'desc' },
        take: 200,
      }),
      this.prisma.taskSubmission.findMany({
        where: { studentId: childId },
        include: {
          task: { select: { id: true, title: true, xpReward: true } },
        },
        orderBy: { submittedAt: 'desc' },
        take: 200,
      }),
    ]);
    const percentages = quizzes.map((q) => Number(q.percentage));
    return {
      profile,
      summary: {
        quizzesTaken: quizzes.length,
        quizzesPassed: quizzes.filter((q) => q.passed).length,
        averageScore: percentages.length
          ? Math.round(
              percentages.reduce((a, b) => a + b, 0) / percentages.length,
            )
          : 0,
        tasksSubmitted: tasks.length,
        tasksAccepted: tasks.filter((t) =>
          ['accepted', 'approved'].includes(t.status),
        ).length,
      },
      quizzes: quizzes.map((q) => ({
        id: q.id,
        title: q.quiz.title,
        score: q.score,
        totalPossible: q.totalPossible,
        percentage: Number(q.percentage),
        passed: q.passed,
        completedAt: q.completedAt,
      })),
      tasks: tasks.map((t) => ({
        id: t.id,
        title: t.task.title,
        status: t.status,
        feedback: t.feedback,
        xpAwarded: t.xpAwarded,
        submittedAt: t.submittedAt,
        reviewedAt: t.reviewedAt,
      })),
    };
  }

  async rewards(childId: string, user: { userId: string; role: string }) {
    await this.assertCanSee(childId, user);
    const [profile, redemptions] = await Promise.all([
      this.profile(childId),
      this.prisma.rewardRedemption.findMany({
        where: { userId: childId },
        include: {
          reward: { select: { id: true, title: true, costPoints: true } },
        },
        orderBy: { requestedAt: 'desc' },
        take: 200,
      }),
    ]);
    return {
      profile,
      redemptions: redemptions.map((r) => ({
        id: r.id,
        reward: r.reward?.title,
        costPoints: r.reward?.costPoints ?? 0,
        status: r.status,
        requestedAt: r.requestedAt,
        reviewedAt: r.reviewedAt,
      })),
    };
  }

  async reading(childId: string, user: { userId: string; role: string }) {
    await this.assertCanSee(childId, user);
    const [profile, plans, progress, verses] = await Promise.all([
      this.profile(childId),
      this.prisma.readingPlan.findMany({ orderBy: { createdAt: 'desc' } }),
      this.prisma.readingPlanProgress.findMany({ where: { userId: childId } }),
      this.prisma.memoryVerse.findMany({
        where: { userId: childId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const byPlan = new Map(progress.map((p) => [p.planId, p]));
    const parse = (j: string | null | undefined) => {
      try {
        return j ? JSON.parse(j) : {};
      } catch {
        return {};
      }
    };
    return {
      profile,
      plans: plans.map((p) => {
        const prog = byPlan.get(p.id);
        const days: number[] = parse(prog?.progress).completedDays || [];
        return {
          id: p.id,
          title: p.title,
          durationDays: p.durationDays,
          completedDays: days.length,
          percent: p.durationDays
            ? Math.round((days.length / p.durationDays) * 100)
            : 0,
          streak: prog?.streak || 0,
        };
      }),
      verses: verses.map((v) => ({
        id: v.id,
        reference: v.reference,
        isMastered: v.isMemorized,
      })),
    };
  }

  async attendance(childId: string, user: { userId: string; role: string }) {
    await this.assertCanSee(childId, user);
    const [profile, records] = await Promise.all([
      this.profile(childId),
      this.prisma.attendance.findMany({
        where: { userId: childId },
        orderBy: { date: 'desc' },
        take: 200,
        include: { class: { select: { id: true, name: true } } },
      }),
    ]);
    const counts = { present: 0, late: 0, absent: 0, excused: 0 } as Record<
      string,
      number
    >;
    for (const r of records) counts[r.status] = (counts[r.status] || 0) + 1;
    const attended = (counts.present || 0) + (counts.late || 0);
    return {
      profile,
      summary: {
        total: records.length,
        ...counts,
        attendanceRate: records.length
          ? Math.round((attended / records.length) * 100)
          : 0,
      },
      attendance: records.map((r) => ({
        id: r.id,
        date: r.date.toISOString().slice(0, 10),
        status: r.status,
        notes: r.notes || '',
        className: r.class?.name || null,
      })),
    };
  }

  async reports(childId: string, user: { userId: string; role: string }) {
    await this.assertCanSee(childId, user);
    const [profile, progress, quizzes] = await Promise.all([
      this.profile(childId),
      this.prisma.lessonProgress.findMany({
        where: { userId: childId },
        include: { lesson: { select: { id: true, title: true } } },
        orderBy: { startedAt: 'desc' },
        take: 200,
      }),
      this.prisma.quizAttempt.findMany({
        where: { studentId: childId },
        include: { quiz: { select: { id: true, title: true } } },
        orderBy: { completedAt: 'desc' },
        take: 200,
      }),
    ]);
    return {
      profile,
      progress: progress.map((p) => ({
        id: p.id,
        status: p.status,
        progress_pct: p.progressPct,
        completed_at: p.completedAt,
        lessons: { id: p.lesson.id, title: p.lesson.title },
      })),
      quizzes: quizzes.map((a) => ({
        id: a.id,
        score: a.score,
        total_possible: a.totalPossible,
        percentage: Number(a.percentage),
        passed: a.passed,
        completed_at: a.completedAt,
        quizzes: { id: a.quiz.id, title: a.quiz.title },
      })),
    };
  }
}
