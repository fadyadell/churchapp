import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { QrGenerateDto, QrScanDto } from './dto/qr.dto';
import { ManualAttendanceDto } from './dto/manual-attendance.dto';
import { Redis } from 'ioredis';
import { randomBytes } from 'crypto';
import { StaffScanDto } from './dto/qr.dto';

import { GamificationService } from '../gamification/gamification.service';

@Injectable()
export class AttendanceService {
  constructor(
    private prisma: PrismaService,
    private gamificationService: GamificationService,
    @Inject('REDIS_CLIENT') private redis: Redis,
  ) {}

  async generateQr(dto: QrGenerateDto, userId: string, role: string) {
    if (role !== 'instructor' && role !== 'admin' && role !== 'priest') {
      throw new ForbiddenException(
        'Only instructors or admins can generate QR codes',
      );
    }

    if (role === 'instructor') {
      await this.verifyInstructorClassAccess(dto.classId, userId, role);
    }

    const token = randomBytes(16).toString('base64url');

    // Store in Redis with a 15 minute TTL
    await this.redis.set(
      `qr:${token}`,
      JSON.stringify({ classId: dto.classId }),
      'EX',
      15 * 60,
    );

    return { token, expiresAt: Date.now() + 15 * 60 * 1000 };
  }

  private async verifyInstructorClassAccess(
    classId: string,
    userId: string,
    role: string,
  ) {
    const classRecord = await this.prisma.class.findUnique({
      where: { id: classId },
      include: { members: true },
    });
    if (!classRecord) {
      throw new NotFoundException('Class not found');
    }
    const isInstructor =
      classRecord.createdBy === userId ||
      classRecord.members.some(
        (m) => m.userId === userId && m.role === 'instructor',
      );
    // Admins and Priests have implicit access to all classes
    if (!isInstructor && role !== 'admin' && role !== 'priest') {
      throw new ForbiddenException('You do not own this class');
    }
  }

  async scanQr(dto: QrScanDto, userId: string) {
    const sessionStr = await this.redis.get(`qr:${dto.token}`);
    if (!sessionStr) {
      throw new BadRequestException('Invalid or expired QR code');
    }
    const session = JSON.parse(sessionStr);

    const membership = await this.prisma.classMember.findUnique({
      where: { classId_userId: { classId: session.classId, userId } },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this class');
    }

    const today = new Date();
    const startOfDay = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );
    const endOfDay = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + 1,
    );

    const existing = await this.prisma.attendance.findFirst({
      where: {
        classId: session.classId,
        userId: userId,
        date: { gte: startOfDay, lt: endOfDay },
      },
    });

    if (existing) {
      return {
        message: 'Attendance already recorded for today',
        record: existing,
      };
    }

    const record = await this.prisma.attendance.create({
      data: {
        classId: session.classId,
        userId: userId,
        date: new Date(),
        status: 'present',
        xpAwarded: 20,
        recordedBy: userId,
      },
    });

    await this.gamificationService.awardActivity(
      userId,
      'attendance',
      record.id,
      20,
      0,
    );
    await this.gamificationService.processXpGain(userId);

    return { message: 'Attendance recorded successfully. +20 XP!', record };
  }

  /**
   * Staff scan a student's personal QR code (which holds the student's id) to mark them present.
   * The class comes from the request, or from the student's only class.
   */
  async staffScan(dto: StaffScanDto, staffId: string, role: string) {
    if (!['instructor', 'admin', 'priest'].includes(role)) {
      throw new ForbiddenException('Only staff can scan attendance');
    }
    const studentId = dto.studentId.trim();
    const student = await this.prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, role: true, displayName: true, isActive: true },
    });
    if (!student || student.role !== 'student' || !student.isActive) {
      throw new NotFoundException('No active student matches this QR code');
    }

    let classId = dto.classId;
    if (!classId) {
      const memberships = await this.prisma.classMember.findMany({
        where: { userId: studentId, role: 'student' },
        select: { classId: true },
      });
      if (memberships.length !== 1) {
        throw new BadRequestException(
          memberships.length === 0
            ? 'This student is not in any class'
            : 'This student is in more than one class. Choose the class first.',
        );
      }
      classId = memberships[0].classId;
    } else {
      const membership = await this.prisma.classMember.findUnique({
        where: { classId_userId: { classId, userId: studentId } },
      });
      if (!membership)
        throw new BadRequestException(
          'This student is not in the selected class',
        );
    }
    if (role === 'instructor') {
      await this.verifyInstructorClassAccess(classId, staffId, role);
    }

    const now = new Date();
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const endOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );
    const existing = await this.prisma.attendance.findFirst({
      where: {
        classId,
        userId: studentId,
        date: { gte: startOfDay, lt: endOfDay },
      },
    });
    const student_ = { id: student.id, displayName: student.displayName };
    if (existing) {
      return {
        success: true,
        alreadyRecorded: true,
        message: 'Attendance already recorded for today',
        student: student_,
        record: existing,
      };
    }
    const record = await this.prisma.attendance.create({
      data: {
        classId,
        userId: studentId,
        date: now,
        status: dto.status || 'present',
        xpAwarded: 20,
        recordedBy: staffId,
      },
    });
    await this.gamificationService.awardActivity(
      studentId,
      'attendance',
      record.id,
      20,
      0,
    );
    await this.gamificationService.processXpGain(studentId);
    return {
      success: true,
      alreadyRecorded: false,
      message: `${student.displayName} marked ${record.status}`,
      student: student_,
      record,
    };
  }

  async submitManual(dto: ManualAttendanceDto, userId: string, role: string) {
    if (role !== 'instructor' && role !== 'admin' && role !== 'priest') {
      throw new ForbiddenException('Access denied to submit attendance');
    }

    if (role === 'instructor') {
      await this.verifyInstructorClassAccess(dto.classId, userId, role);
    }

    const today = new Date();
    const startOfDay = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );
    const endOfDay = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + 1,
    );

    const records = await this.prisma.$transaction(async (tx) => {
      const results = [];
      for (const r of dto.records) {
        // Prevent duplicate attendance for the same day
        const existing = await tx.attendance.findFirst({
          where: {
            classId: dto.classId,
            userId: r.studentId,
            date: { gte: startOfDay, lt: endOfDay },
          },
        });

        if (existing) {
          // If already marked, skip or optionally update. Here we just skip to prevent dupes.
          continue;
        }

        const points = r.status === 'present' ? 20 : 0;

        const newRecord = await tx.attendance.create({
          data: {
            classId: dto.classId,
            userId: r.studentId,
            date: new Date(),
            status: r.status,
            xpAwarded: points,
            recordedBy: userId,
          },
        });
        results.push(newRecord);

        // Notify parents if absent
        if (r.status === 'absent') {
          const student = await tx.user.findUnique({
            where: { id: r.studentId },
            include: { family: true },
          });
          const classRecord = await tx.class.findUnique({
            where: { id: dto.classId },
          });

          if (student?.family) {
            const payload = JSON.stringify({
              title: 'إشعار غياب',
              message: `تغيب ${student.displayName} عن درس ${classRecord?.name || 'مدارس الأحد'} اليوم.`,
              studentId: r.studentId,
              classId: dto.classId,
            });

            if (student.family.fatherId) {
              await tx.notification.create({
                data: {
                  userId: student.family.fatherId,
                  channel: 'in-app',
                  type: 'absence',
                  payload,
                },
              });
            }
            if (student.family.motherId) {
              await tx.notification.create({
                data: {
                  userId: student.family.motherId,
                  channel: 'in-app',
                  type: 'absence',
                  payload,
                },
              });
            }
          }
        }
      }
      return results;
    });

    // Process gamification idempotently after transaction
    for (const record of records) {
      if (record.xpAwarded > 0) {
        await this.gamificationService.awardActivity(
          record.userId,
          'attendance',
          record.id,
          record.xpAwarded,
          0,
        );
        await this.gamificationService.processXpGain(record.userId);
      }
    }

    return { message: 'Attendance submitted successfully', records };
  }

  async getStudentAttendancePercentage(
    studentId: string,
    classId: string,
    userId: string,
    role: string,
  ) {
    if (role === 'student' && studentId !== userId) {
      throw new ForbiddenException('You can only view your own attendance');
    }
    if (role === 'parent') {
      const parentChild = await this.prisma.family.findFirst({
        where: {
          OR: [{ fatherId: userId }, { motherId: userId }],
          children: { some: { id: studentId } },
        },
      });
      if (!parentChild) {
        throw new ForbiddenException('You can only view your own children');
      }
    }

    const totalSessions = await this.prisma.attendance.groupBy({
      by: ['date'],
      where: { classId },
    });

    const attendedSessions = await this.prisma.attendance.count({
      where: { classId, userId: studentId, status: 'present' },
    });

    const total = totalSessions.length;
    const percentage = total > 0 ? (attendedSessions / total) * 100 : 0;

    return {
      attended: attendedSessions,
      total,
      percentage: Math.round(percentage),
    };
  }

  async getReports(classId: string, userId: string, role: string) {
    if (role !== 'instructor' && role !== 'admin' && role !== 'priest') {
      throw new ForbiddenException('Access denied');
    }

    if (role === 'instructor') {
      await this.verifyInstructorClassAccess(classId, userId, role);
    }

    return this.prisma.attendance.findMany({
      where: { classId },
      include: {
        student: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { date: 'desc' },
    });
  }
}
