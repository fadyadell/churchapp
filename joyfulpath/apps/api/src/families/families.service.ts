import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FamiliesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Every family with its parents' contacts and its children's progress. */
  async findAll(search?: string) {
    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        {
          children: {
            some: { displayName: { contains: search, mode: 'insensitive' } },
          },
        },
        { father: { displayName: { contains: search, mode: 'insensitive' } } },
        { mother: { displayName: { contains: search, mode: 'insensitive' } } },
      ];
    }
    const parent = {
      select: { id: true, displayName: true, phone: true, email: true },
    };
    const families = await this.prisma.family.findMany({
      where,
      orderBy: { name: 'asc' },
      take: 500,
      include: {
        father: parent,
        mother: parent,
        children: {
          where: { deletedAt: null, role: 'student' },
          select: {
            id: true,
            displayName: true,
            totalXp: true,
            currentStreak: true,
            lastActiveAt: true,
            classMembers: {
              select: { class: { select: { id: true, name: true } } },
            },
          },
        },
      },
    });
    const childIds = families.flatMap((f) => f.children.map((c) => c.id));
    const since = new Date(Date.now() - 56 * 864e5);
    const attendance = await this.prisma.attendance.groupBy({
      by: ['userId', 'status'],
      where: { userId: { in: childIds }, date: { gte: since } },
      _count: { _all: true },
    });
    const rate = new Map<string, { total: number; attended: number }>();
    for (const a of attendance) {
      const r = rate.get(a.userId) || { total: 0, attended: 0 };
      r.total += a._count._all;
      if (a.status === 'present' || a.status === 'late')
        r.attended += a._count._all;
      rate.set(a.userId, r);
    }
    return families.map((f) => ({
      id: f.id,
      name: f.name,
      father: f.father,
      mother: f.mother,
      children: f.children.map(({ classMembers, ...c }) => {
        const r = rate.get(c.id);
        return {
          ...c,
          classes: classMembers.map((m) => m.class),
          attendanceRate:
            r && r.total ? Math.round((r.attended / r.total) * 100) : null,
        };
      }),
    }));
  }
}
