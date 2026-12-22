import {
  Injectable,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getClassOverview(classId: string, userId: string, role: string) {
    if (role === 'student' || role === 'parent') {
      throw new ForbiddenException('Access denied');
    }

    const totalStudents = await this.prisma.classMember.count({
      where: { classId },
    });

    // Calculate average attendance rate efficiently
    const presentCount = await this.prisma.attendance.count({
      where: { classId, status: 'present' },
    });
    const totalAttendance = await this.prisma.attendance.count({
      where: { classId },
    });
    const attendanceRate =
      totalAttendance > 0 ? (presentCount / totalAttendance) * 100 : 0;

    // Get recent quiz attempts
    const recentAttempts = await this.prisma.quizAttempt.findMany({
      where: { quiz: { classId } },
      orderBy: { completedAt: 'desc' },
      take: 10,
      include: {
        student: { select: { firstName: true, lastName: true } },
        quiz: { select: { title: true } },
      },
    });

    return {
      totalStudents,
      attendanceRate: Math.round(attendanceRate),
      totalClasses: await this.prisma.lesson.count({ where: { classId } }),
      recentAttempts,
    };
  }

  async getGlobalDashboard(role: string) {
    if (role !== 'admin' && role !== 'priest') {
      throw new ForbiddenException('Access denied');
    }

    const totalStudents = await this.prisma.user.count({
      where: { role: 'student', isActive: true },
    });

    const presentCount = await this.prisma.attendance.count({
      where: { status: 'present' },
    });
    const totalAttendance = await this.prisma.attendance.count();
    const attendanceRate =
      totalAttendance > 0 ? (presentCount / totalAttendance) * 100 : 0;

    const totalLessons = await this.prisma.lesson.count({
      where: { deletedAt: null },
    });

    const activeUsers = await this.prisma.user.count({
      where: {
        lastActiveAt: {
          gte: new Date(new Date().setDate(new Date().getDate() - 7)), // Active in last 7 days
        },
      },
    });

    return {
      totalStudents,
      activeUsers,
      attendanceRate: Math.round(attendanceRate),
      totalLessons,
    };
  }
  async getStudentAnalytics(
    studentId: string,
    currentUserId: string,
    role: string,
  ) {
    // 1. Authorization
    let authorized = false;
    if (['admin', 'priest'].includes(role)) {
      authorized = true;
    } else if (role === 'student' && currentUserId === studentId) {
      authorized = true;
    } else if (role === 'parent') {
      const parent = await this.prisma.user.findUnique({
        where: { id: currentUserId },
      });
      const student = await this.prisma.user.findUnique({
        where: { id: studentId },
      });
      if (parent?.familyId && parent.familyId === student?.familyId) {
        authorized = true;
      }
    } else if (role === 'instructor') {
      const classes = await this.prisma.class.findMany({
        where: { createdBy: currentUserId },
      });
      const classIds = classes.map((c) => c.id);
      const isMember = await this.prisma.classMember.findFirst({
        where: { userId: studentId, classId: { in: classIds } },
      });
      if (isMember) authorized = true;
    }

    if (!authorized) {
      throw new ForbiddenException(
        "Access denied to view this student's analytics",
      );
    }

    // 2. Fetch Student Analytics
    const student = await this.prisma.user.findUnique({
      where: { id: studentId },
      include: {
        currentLevel: true,
      },
    });

    // Attendance
    const presentCount = await this.prisma.attendance.count({
      where: { userId: studentId, status: 'present' },
    });
    const totalAttendance = await this.prisma.attendance.count({
      where: { userId: studentId },
    });
    const attendanceRate =
      totalAttendance > 0 ? (presentCount / totalAttendance) * 100 : 0;

    // Task & Quiz Completion
    const completedTasks = await this.prisma.taskSubmission.count({
      where: { studentId: studentId, status: 'approved' }, // or whatever status denotes done
    });
    const quizAttempts = await this.prisma.quizAttempt.findMany({
      where: { studentId: studentId },
      orderBy: { completedAt: 'desc' },
      take: 10,
    });

    // Aggregations
    const avgQuizScore =
      quizAttempts.length > 0
        ? quizAttempts.reduce((acc, curr) => acc + Number(curr.percentage), 0) /
          quizAttempts.length
        : 0;

    const achievementsCount = await this.prisma.studentAchievement.count({
      where: { userId: studentId },
    });

    return {
      overview: {
        totalXp: student?.totalXp || 0,
        totalPoints: student?.totalPoints || 0,
        currentStreak: student?.currentStreak || 0,
        longestStreak: student?.longestStreak || 0,
        level: student?.currentLevel?.title || 'Beginner',
      },
      attendance: {
        present: presentCount,
        absent: totalAttendance - presentCount,
        rate: Math.round(attendanceRate),
      },
      learning: {
        tasksCompleted: completedTasks,
        quizAvgScore: Math.round(avgQuizScore),
        achievementsCount: achievementsCount,
      },
      recentQuizzes: quizAttempts,
    };
  }

  /**
   * Overview for the admin analytics dashboard: engagement, lesson completion, quiz results,
   * task submissions and top students. Instructors only see their own classes.
   */
  async getOverview(
    userId: string,
    role: string,
    opts: { classId?: string; startDate?: string; endDate?: string },
  ) {
    if (!['admin', 'priest', 'instructor'].includes(role)) {
      throw new ForbiddenException('Access denied');
    }
    let classIds: string[] | undefined;
    if (role === 'instructor') {
      const classes = await this.prisma.class.findMany({
        where: {
          OR: [
            { createdBy: userId },
            { members: { some: { userId, role: 'instructor' } } },
          ],
        },
        select: { id: true },
      });
      classIds = classes.map((c) => c.id);
      if (opts.classId && !classIds.includes(opts.classId)) {
        throw new ForbiddenException('You do not teach this class');
      }
    }
    if (opts.classId) classIds = [opts.classId];

    const end = opts.endDate ? new Date(opts.endDate) : new Date();
    const start = opts.startDate
      ? new Date(opts.startDate)
      : new Date(end.getTime() - 90 * 864e5);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Invalid date range');
    }
    const classFilter = classIds ? { classId: { in: classIds } } : {};
    const studentWhere: any = {
      role: 'student',
      isActive: true,
      deletedAt: null,
    };
    if (classIds)
      studentWhere.classMembers = { some: { classId: { in: classIds } } };

    const [students, lessons, quizzes, tasks] = await Promise.all([
      this.prisma.user.findMany({
        where: studentWhere,
        select: {
          id: true,
          displayName: true,
          totalXp: true,
          totalPoints: true,
          currentStreak: true,
          lastActiveAt: true,
          _count: { select: { studentBadges: true } },
        },
      }),
      this.prisma.lesson.findMany({
        where: { ...classFilter, deletedAt: null, status: 'published' },
        select: {
          id: true,
          title: true,
          progress: { select: { status: true, completedAt: true } },
        },
        take: 50,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.quiz.findMany({
        where: { ...classFilter, deletedAt: null },
        select: {
          id: true,
          title: true,
          attempts: {
            where: { completedAt: { gte: start, lte: end } },
            select: { percentage: true, passed: true },
          },
        },
        take: 50,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.task.findMany({
        where: { ...classFilter, deletedAt: null },
        select: {
          id: true,
          title: true,
          submissions: {
            where: { submittedAt: { gte: start, lte: end } },
            select: { status: true },
          },
        },
        take: 50,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const totalXp = students.reduce((sum, st) => sum + st.totalXp, 0);
    const activeStudents = students.filter(
      (st) =>
        st.lastActiveAt && st.lastActiveAt >= start && st.lastActiveAt <= end,
    ).length;

    return {
      period: { startDate: start.toISOString(), endDate: end.toISOString() },
      engagementMetrics: {
        activeStudents,
        totalStudents: students.length,
        totalXp,
        averageXp: students.length ? Math.round(totalXp / students.length) : 0,
      },
      lessonCompletion: lessons.map((l) => {
        const completed = l.progress.filter(
          (p) => p.status === 'completed',
        ).length;
        return {
          lessonId: l.id,
          title: l.title,
          total: students.length,
          completed,
          completionRate: students.length
            ? Math.round((completed / students.length) * 100)
            : 0,
        };
      }),
      quizPerformance: quizzes.map((q) => {
        const n = q.attempts.length;
        return {
          quizId: q.id,
          title: q.title,
          attempts: n,
          averageScore: n
            ? Math.round(
                q.attempts.reduce((a, t) => a + Number(t.percentage), 0) / n,
              )
            : 0,
          passRate: n
            ? Math.round((q.attempts.filter((t) => t.passed).length / n) * 100)
            : 0,
        };
      }),
      taskSubmissions: tasks.map((t) => ({
        taskId: t.id,
        title: t.title,
        total: t.submissions.length,
        pending: t.submissions.filter((x) => x.status === 'pending').length,
        approved: t.submissions.filter((x) =>
          ['accepted', 'approved'].includes(x.status),
        ).length,
        rejected: t.submissions.filter((x) => x.status === 'rejected').length,
      })),
      topStudents: [...students]
        .sort((a, b) => b.totalXp - a.totalXp)
        .slice(0, 10)
        .map((st) => ({
          id: st.id,
          name: st.displayName,
          xp: st.totalXp,
          points: st.totalPoints,
          streak: st.currentStreak,
          badges: st._count.studentBadges,
        })),
    };
  }

  /** Charts for the admin analytics page. Admins and priests see everyone; instructors their classes. */
  async getInsights(userId: string, role: string) {
    if (!['admin', 'priest', 'instructor'].includes(role)) {
      throw new ForbiddenException('Access denied');
    }
    let classIds: string[] | undefined;
    if (role === 'instructor') {
      const classes = await this.prisma.class.findMany({
        where: {
          OR: [
            { createdBy: userId },
            { members: { some: { userId, role: 'instructor' } } },
          ],
        },
        select: { id: true },
      });
      classIds = classes.map((c) => c.id);
    }
    const studentWhere: any = { role: 'student', deletedAt: null };
    if (classIds)
      studentWhere.classMembers = { some: { classId: { in: classIds } } };

    const now = new Date();
    const day = 864e5;
    const eightWeeksAgo = new Date(now.getTime() - 56 * day);
    const fourWeeksAgo = new Date(now.getTime() - 28 * day);

    const students = await this.prisma.user.findMany({
      where: studentWhere,
      select: {
        id: true,
        displayName: true,
        totalXp: true,
        totalPoints: true,
        longestStreak: true,
        currentLevel: { select: { levelNumber: true } },
        _count: { select: { studentBadges: true } },
      },
    });
    const ids = students.map((s) => s.id);
    const inIds = { in: ids };

    const [
      attendance,
      xpEntries,
      lessonDone,
      quizAttempts,
      classes,
      redemptions,
    ] = await Promise.all([
      this.prisma.attendance.findMany({
        where: {
          userId: inIds,
          date: { gte: eightWeeksAgo },
          ...(classIds ? { classId: { in: classIds } } : {}),
        },
        select: { date: true, status: true, classId: true },
      }),
      this.prisma.xpEntry.findMany({
        where: { userId: inIds, createdAt: { gte: fourWeeksAgo } },
        select: { userId: true, createdAt: true },
      }),
      this.prisma.lessonProgress.groupBy({
        by: ['userId'],
        where: { userId: inIds, status: 'completed' },
        _count: { _all: true },
      }),
      this.prisma.quizAttempt.groupBy({
        by: ['studentId'],
        where: { studentId: inIds },
        _count: { _all: true },
      }),
      this.prisma.class.findMany({
        where: classIds ? { id: { in: classIds } } : {},
        select: { id: true, name: true },
      }),
      this.prisma.rewardRedemption.findMany({
        where: { userId: inIds, status: { in: ['pending', 'fulfilled'] } },
        select: { reward: { select: { costPoints: true } } },
      }),
    ]);

    const attended = (st: string) => st === 'present' || st === 'late';
    // Attendance rate per week, oldest first
    const attendanceTrend = Array.from({ length: 8 }, (_, i) => {
      const start = new Date(eightWeeksAgo.getTime() + i * 7 * day);
      const end = new Date(start.getTime() + 7 * day);
      const rows = attendance.filter((a) => a.date >= start && a.date < end);
      return {
        week: `W${i + 1}`,
        value: rows.length
          ? Math.round(
              (rows.filter((a) => attended(a.status)).length / rows.length) *
                100,
            )
          : 0,
      };
    });

    // Mon..Sun index from JS getDay (0 = Sun)
    const dow = (d: Date) => (d.getDay() + 6) % 7;
    const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const activeByDay = DAYS.map(() => new Set<string>());
    const heatmap = Array.from(
      { length: 4 },
      () => Array(7).fill(0) as number[],
    );
    for (const e of xpEntries) {
      activeByDay[dow(e.createdAt)].add(e.userId);
      const week = Math.min(
        3,
        Math.floor(
          (e.createdAt.getTime() - fourWeeksAgo.getTime()) / (7 * day),
        ),
      );
      heatmap[week][dow(e.createdAt)]++;
    }

    const brackets = [
      { bracket: '0 – 100', min: 0, max: 100, color: 'bg-red-400' },
      { bracket: '100 – 500', min: 100, max: 500, color: 'bg-orange-400' },
      { bracket: '500 – 1000', min: 500, max: 1000, color: 'bg-yellow-400' },
      { bracket: '1000 – 2000', min: 1000, max: 2000, color: 'bg-green-400' },
      { bracket: '2000+', min: 2000, max: Infinity, color: 'bg-blue-500' },
    ];

    const lessonsBy = new Map(lessonDone.map((l) => [l.userId, l._count._all]));
    const quizzesBy = new Map(
      quizAttempts.map((q) => [q.studentId, q._count._all]),
    );
    const total = students.length;
    const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
    const funnel = [
      { stage: 'Registered', stageAr: 'مسجل', count: total },
      {
        stage: 'First Lesson',
        stageAr: 'أول درس',
        count: students.filter((s) => (lessonsBy.get(s.id) || 0) >= 1).length,
      },
      {
        stage: 'First Quiz',
        stageAr: 'أول اختبار',
        count: students.filter((s) => (quizzesBy.get(s.id) || 0) >= 1).length,
      },
      {
        stage: '5-Day Streak',
        stageAr: 'سلسلة 5 أيام',
        count: students.filter((s) => s.longestStreak >= 5).length,
      },
      {
        stage: '10 Lessons',
        stageAr: '10 دروس',
        count: students.filter((s) => (lessonsBy.get(s.id) || 0) >= 10).length,
      },
    ].map((f) => ({ ...f, pct: pct(f.count) }));

    const classPerformance = classes
      .map((c) => {
        const rows = attendance.filter((a) => a.classId === c.id);
        return {
          name: c.name,
          value: rows.length
            ? Math.round(
                (rows.filter((a) => attended(a.status)).length / rows.length) *
                  100,
              )
            : 0,
          records: rows.length,
        };
      })
      .filter((c) => c.records > 0);

    const totalPointsRedeemed = redemptions.reduce(
      (sum, r) => sum + (r.reward?.costPoints || 0),
      0,
    );
    const pointsHeld = students.reduce((sum, s) => sum + s.totalPoints, 0);

    return {
      totalStudents: total,
      totalPointsRedeemed,
      totalPointsAwarded: pointsHeld + totalPointsRedeemed,
      attendanceTrend,
      weeklyActive: DAYS.map((label, i) => ({
        label,
        value: activeByDay[i].size,
      })),
      heatmap,
      days: DAYS,
      xpDistribution: brackets.map((b) => ({
        bracket: b.bracket,
        color: b.color,
        count: students.filter((s) => s.totalXp >= b.min && s.totalXp < b.max)
          .length,
      })),
      topStudents: [...students]
        .sort((a, b) => b.totalXp - a.totalXp)
        .slice(0, 5)
        .map((s) => ({
          id: s.id,
          name: s.displayName,
          xp: s.totalXp,
          level: s.currentLevel?.levelNumber ?? 1,
          badges: s._count.studentBadges,
        })),
      retentionFunnel: funnel,
      classPerformance,
    };
  }
}
