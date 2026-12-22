import type { PrismaService } from '../prisma/prisma.service';

/**
 * Read-only summaries the mobile app shows. Each one is built from existing tables;
 * nothing here writes data.
 */

type Db = PrismaService;

const personSelect = {
  id: true,
  firstName: true,
  lastName: true,
  displayName: true,
} as const;

function percent(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

function parseMetadata(value: string | null | undefined): Record<string, any> {
  try {
    const parsed = JSON.parse(value || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/** GET /gamification/me: the caller's XP, level, streak, stats and achievements. */
export async function gamificationMe(db: Db, userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      totalXp: true,
      totalPoints: true,
      currentStreak: true,
      longestStreak: true,
    },
  });
  const xp = user?.totalXp ?? 0;
  const levels = await db.level.findMany({ orderBy: { minXp: 'asc' } });
  const level = [...levels].reverse().find((l) => xp >= l.minXp) ?? null;
  const next = level ? levels.find((l) => l.minXp > level.minXp) : undefined;
  let levelProgress = 100;
  if (level && next) {
    levelProgress = Math.min(
      100,
      Math.max(
        0,
        Math.round(((xp - level.minXp) / (next.minXp - level.minXp)) * 100),
      ),
    );
  } else if (!level) {
    levelProgress = 0;
  }

  const [lessonsCompleted, passedQuizzes, present, attendanceTotal] =
    await Promise.all([
      db.lessonProgress.count({ where: { userId, status: 'completed' } }),
      db.quizAttempt.findMany({
        where: { studentId: userId, passed: true },
        distinct: ['quizId'],
        select: { quizId: true },
      }),
      db.attendance.count({ where: { userId, status: 'present' } }),
      db.attendance.count({ where: { userId } }),
    ]);

  const [achievements, earned] = await Promise.all([
    db.achievement.findMany({ orderBy: { createdAt: 'asc' } }),
    db.studentAchievement.findMany({
      where: { userId },
      select: { achievementId: true, earnedAt: true },
    }),
  ]);
  const earnedAt = new Map(earned.map((e) => [e.achievementId, e.earnedAt]));

  return {
    xp,
    points: user?.totalPoints ?? 0,
    streak: user?.currentStreak ?? 0,
    longestStreak: user?.longestStreak ?? 0,
    level: level
      ? {
          number: level.levelNumber,
          title: level.title,
          titleAr: level.titleAr,
        }
      : { number: 1, title: 'Beginner', titleAr: null },
    levelProgress,
    stats: {
      lessonsCompleted,
      quizzesPassed: passedQuizzes.length,
      attendanceRate: percent(present, attendanceTotal),
    },
    achievements: achievements.map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      category: a.category,
      earned: earnedAt.has(a.id),
      earnedAt: earnedAt.get(a.id) ?? null,
    })),
  };
}

/** GET /gamification/leaderboard/mine: the students of the caller's first class, by XP. */
export async function myClassLeaderboard(db: Db, userId: string) {
  const membership = await db.classMember.findFirst({
    where: { userId, isActive: true, class: { deletedAt: null } },
    orderBy: { joinedAt: 'asc' },
    select: { class: { select: { id: true, name: true } } },
  });
  if (!membership) return { classId: null, className: null, entries: [] };
  const members = await db.classMember.findMany({
    where: {
      classId: membership.class.id,
      role: 'student',
      isActive: true,
      user: { isActive: true, deletedAt: null },
    },
    select: {
      user: { select: { ...personSelect, avatarUrl: true, totalXp: true } },
    },
  });
  const entries = members
    .map((m) => m.user)
    .sort((a, b) => b.totalXp - a.totalXp)
    .map((u, i) => ({ ...u, rank: i + 1, isMe: u.id === userId }));
  return {
    classId: membership.class.id,
    className: membership.class.name,
    entries,
  };
}

/** GET /attendance/me: the caller's own attendance history and rate. */
export async function myAttendance(db: Db, userId: string) {
  const [present, total, records] = await Promise.all([
    db.attendance.count({ where: { userId, status: 'present' } }),
    db.attendance.count({ where: { userId } }),
    db.attendance.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: 100,
      select: {
        id: true,
        status: true,
        date: true,
        class: { select: { id: true, name: true } },
      },
    }),
  ]);
  return { present, total, rate: percent(present, total), records };
}

/** GET /store/redemptions/mine: the caller's own reward requests. */
export async function myRedemptions(db: Db, userId: string) {
  const rows = await db.rewardRedemption.findMany({
    where: { userId },
    orderBy: { requestedAt: 'desc' },
    include: {
      reward: { select: { title: true, metadata: true, costPoints: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    rewardId: r.rewardId,
    status: r.status,
    createdAt: r.requestedAt,
    reviewedAt: r.reviewedAt,
    itemTitle: r.reward.title,
    itemTitleAr: parseMetadata(r.reward.metadata).titleAr ?? null,
    pointsCost: r.reward.costPoints,
  }));
}

/** GET /analytics/supervision (admin, priest): figures per class and per instructor. */
export async function supervision(db: Db) {
  const classes = await db.class.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      createdBy: true,
      creator: { select: { ...personSelect, role: true, phone: true } },
      members: {
        where: { isActive: true },
        select: {
          role: true,
          user: {
            select: {
              ...personSelect,
              phone: true,
              totalXp: true,
              role: true,
              deletedAt: true,
            },
          },
        },
      },
    },
  });

  const classRows = await Promise.all(
    classes.map(async (c) => {
      const students = c.members
        .filter((m) => m.role === 'student' && !m.user.deletedAt)
        .map((m) => m.user);
      const instructors = c.members
        .filter((m) => m.role === 'instructor')
        .map((m) => m.user);
      if (
        c.creator?.role === 'instructor' &&
        !instructors.some((i) => i.id === c.createdBy)
      ) {
        instructors.unshift({ ...c.creator, totalXp: 0, deletedAt: null });
      }
      const [present, attendance, lessons, tasks, quizzes] = await Promise.all([
        db.attendance.count({ where: { classId: c.id, status: 'present' } }),
        db.attendance.count({ where: { classId: c.id } }),
        db.lesson.count({ where: { classId: c.id, deletedAt: null } }),
        db.task.count({ where: { classId: c.id, deletedAt: null } }),
        db.quiz.count({ where: { classId: c.id, deletedAt: null } }),
      ]);
      const xpTotal = students.reduce((sum, s) => sum + s.totalXp, 0);
      return {
        id: c.id,
        name: c.name,
        instructors: instructors.map((i) => ({
          id: i.id,
          firstName: i.firstName,
          lastName: i.lastName,
          displayName: i.displayName,
          phone: i.phone,
        })),
        studentIds: students.map((s) => s.id),
        studentCount: students.length,
        averageXp: students.length ? Math.round(xpTotal / students.length) : 0,
        attendanceRate: percent(present, attendance),
        lessons,
        tasks,
        quizzes,
      };
    }),
  );

  const instructorUsers = await db.user.findMany({
    where: { role: 'instructor', deletedAt: null },
    orderBy: { firstName: 'asc' },
    select: { ...personSelect, phone: true },
  });
  const instructors = instructorUsers.map((u) => {
    const mine = classRows.filter((c) =>
      c.instructors.some((i) => i.id === u.id),
    );
    const studentIds = new Set(mine.flatMap((c) => c.studentIds));
    return {
      ...u,
      classes: mine.map((c) => ({ id: c.id, name: c.name })),
      studentCount: studentIds.size,
    };
  });

  return {
    classes: classRows.map(({ studentIds: _ids, ...c }) => c),
    instructors,
  };
}

/** GET /priests/families (admin, priest): each family with its parents and children. */
export async function familiesOverview(db: Db, search?: string) {
  const term = search?.trim();
  const parentSelect = { ...personSelect, phone: true };
  const families = await db.family.findMany({
    where: term
      ? {
          OR: [
            { name: { contains: term, mode: 'insensitive' } },
            {
              children: {
                some: {
                  OR: [
                    { firstName: { contains: term, mode: 'insensitive' } },
                    { lastName: { contains: term, mode: 'insensitive' } },
                    { displayName: { contains: term, mode: 'insensitive' } },
                  ],
                },
              },
            },
          ],
        }
      : undefined,
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      father: { select: parentSelect },
      mother: { select: parentSelect },
      children: {
        where: { role: 'student', deletedAt: null },
        orderBy: { firstName: 'asc' },
        select: {
          ...personSelect,
          username: true,
          schoolYear: true,
          classMembers: {
            where: { isActive: true },
            select: { class: { select: { id: true, name: true } } },
          },
        },
      },
    },
  });
  return families.map((f) => ({
    ...f,
    children: f.children.map(({ classMembers, ...child }) => ({
      ...child,
      classes: classMembers.map((m) => m.class),
    })),
  }));
}
