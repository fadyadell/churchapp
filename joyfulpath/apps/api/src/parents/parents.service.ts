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
        displayName: true,
        firstName: true,
        lastName: true,
        avatarUrl: true,
        totalXp: true,
        totalPoints: true,
        currentStreak: true,
      },
    });
    if (!child) throw new NotFoundException('Child not found');
    return child;
  }

  async children(user: { userId: string; role: string }) {
    const ids =
      user.role === 'parent'
        ? await getChildIdsForParent(this.prisma, user.userId)
        : [];
    const children = await this.prisma.user.findMany({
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
        currentLevel: {
          select: { levelNumber: true, title: true, titleAr: true },
        },
      },
      orderBy: { firstName: 'asc' },
    });
    const completed = await this.prisma.lessonProgress.groupBy({
      by: ['userId'],
      where: { userId: { in: ids }, status: 'completed' },
      _count: { _all: true },
    });
    const done = new Map(completed.map((c) => [c.userId, c._count._all]));
    return {
      children: children.map((c) => ({
        ...c,
        lessonsCompleted: done.get(c.id) ?? 0,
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
