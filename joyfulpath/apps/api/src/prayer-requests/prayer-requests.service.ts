import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePrayerRequestDto,
  UpdatePrayerRequestDto,
} from './dto/prayer-request.dto';

@Injectable()
export class PrayerRequestsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreatePrayerRequestDto, userId: string) {
    return this.prisma.prayerRequest.create({
      data: {
        studentId: userId,
        type: dto.type,
        title: dto.title,
        body: dto.body,
        isPrivate: dto.isPrivate || false,
      },
    });
  }

  async update(
    id: string,
    dto: UpdatePrayerRequestDto,
    userId: string,
    role: string,
  ) {
    const request = await this.prisma.prayerRequest.findUnique({
      where: { id },
    });
    if (!request) throw new NotFoundException('Prayer request not found');

    const isStaff = ['admin', 'priest', 'instructor'].includes(role);
    if (!isStaff && request.studentId !== userId) {
      throw new ForbiddenException(
        'You can only update your own prayer requests',
      );
    }

    if (dto.response?.trim()) {
      if (!isStaff)
        throw new ForbiddenException(
          'Only staff can respond to prayer requests',
        );
      await this.prisma.prayerResponse.create({
        data: {
          prayerRequestId: id,
          responderId: userId,
          message: dto.response.trim(),
        },
      });
    }

    const addressing = dto.isAddressed !== undefined && isStaff;
    const updated = await this.prisma.prayerRequest.update({
      where: { id },
      data: addressing
        ? {
            isAddressed: dto.isAddressed,
            addressedBy: dto.isAddressed ? userId : null,
            addressedAt: dto.isAddressed ? new Date() : null,
          }
        : dto.response?.trim()
          ? { isAddressed: true, addressedBy: userId, addressedAt: new Date() }
          : {},
    });
    return updated;
  }

  /** "I prayed for this": once per person, toggled. */
  async amen(id: string, userId: string, role: string) {
    const request = await this.prisma.prayerRequest.findUnique({
      where: { id },
    });
    if (!request) throw new NotFoundException('Prayer request not found');
    const isStaff = ['admin', 'priest', 'instructor'].includes(role);
    if (request.isPrivate && !isStaff && request.studentId !== userId) {
      throw new NotFoundException('Prayer request not found');
    }
    const existing = await this.prisma.prayerAmen.findUnique({
      where: { prayerRequestId_userId: { prayerRequestId: id, userId } },
    });
    if (existing) {
      await this.prisma.prayerAmen.delete({ where: { id: existing.id } });
    } else {
      await this.prisma.prayerAmen.create({
        data: { prayerRequestId: id, userId },
      });
    }
    const prayedCount = await this.prisma.prayerAmen.count({
      where: { prayerRequestId: id },
    });
    return { id, isPrayedFor: !existing, prayedCount };
  }

  async findAll(userId: string, role: string) {
    const isStaff = !(role === 'student' || role === 'parent');
    const rows = await this.prisma.prayerRequest.findMany({
      where: isStaff
        ? {}
        : { OR: [{ studentId: userId }, { isPrivate: false }] },
      orderBy: { createdAt: 'desc' },
      take: 300,
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            displayName: true,
          },
        },
        responses: {
          orderBy: { createdAt: 'asc' },
          include: { responder: { select: { displayName: true, role: true } } },
        },
        _count: { select: { amens: true } },
        amens: { where: { userId }, select: { id: true } },
      },
    });
    return rows.map(({ amens, _count, ...r }) => ({
      ...r,
      // Simple fields the prayer wall pages use.
      studentName:
        r.student?.displayName ||
        `${r.student?.firstName ?? ''} ${r.student?.lastName ?? ''}`.trim(),
      content: r.body,
      isMine: r.studentId === userId,
      prayedCount: _count.amens,
      isPrayedFor: amens.length > 0,
      response: r.responses.length
        ? r.responses[r.responses.length - 1].message
        : null,
      responses: r.responses.map((x) => ({
        id: x.id,
        message: x.message,
        responderName: x.responder?.displayName,
        responderRole: x.responder?.role,
        createdAt: x.createdAt,
      })),
    }));
  }
}
