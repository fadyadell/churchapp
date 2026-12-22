import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

const EDITABLE = [
  'title',
  'description',
  'type',
  'date',
  'time',
  'endTime',
  'location',
  'maxCapacity',
  'isPublic',
];
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  async create(createEventDto: CreateEventDto, userId: string, role: string) {
    if (role !== 'admin' && role !== 'priest') {
      throw new ForbiddenException('Only admins or priests can create events');
    }

    return this.prisma.event.create({
      data: {
        ...createEventDto,
        date: new Date(createEventDto.date),
      },
    });
  }

  async findAll(role: string, includePast = false) {
    const isStaff = ['admin', 'priest', 'instructor'].includes(role);
    const whereClause: any =
      isStaff && includePast ? {} : { date: { gte: new Date() } };
    if (role === 'student' || role === 'parent') {
      whereClause.isPublic = true;
    }

    return this.prisma.event.findMany({
      orderBy: { date: 'asc' },
      where: whereClause,
    });
  }

  async update(id: string, updateData: any, role: string) {
    if (role !== 'admin' && role !== 'priest' && role !== 'instructor') {
      throw new ForbiddenException('Unauthorized to update events');
    }
    const data: any = {};
    for (const k of EDITABLE)
      if (updateData?.[k] !== undefined) data[k] = updateData[k];
    if (data.date) data.date = new Date(data.date);
    if (data.maxCapacity !== undefined)
      data.maxCapacity = Number(data.maxCapacity);
    try {
      return await this.prisma.event.update({ where: { id }, data });
    } catch (e: any) {
      if (e?.code === 'P2025') throw new NotFoundException('Event not found');
      throw e;
    }
  }

  async remove(id: string, role: string) {
    if (role !== 'admin' && role !== 'priest' && role !== 'instructor') {
      throw new ForbiddenException('Unauthorized to delete events');
    }
    return this.prisma.event.delete({ where: { id } });
  }

  /** Ids of the events this user has signed up for. */
  async myRsvps(userId: string) {
    const rows = await this.prisma.eventRsvp.findMany({
      where: { userId },
      select: { eventId: true },
    });
    return { registeredEvents: rows.map((r) => r.eventId) };
  }

  async rsvp(eventId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) throw new NotFoundException('Event not found');
      const existing = await tx.eventRsvp.findUnique({
        where: { eventId_userId: { eventId, userId } },
      });
      if (existing) {
        return { success: true, message: 'You are already signed up', event };
      }
      // Conditional increment: only succeeds while there is still room, so two
      // simultaneous sign-ups can't overfill the event.
      const bumped = await tx.event.updateMany({
        where: { id: eventId, currentRsvp: { lt: event.maxCapacity } },
        data: { currentRsvp: { increment: 1 } },
      });
      if (bumped.count === 0)
        throw new BadRequestException('Event is at maximum capacity');
      await tx.eventRsvp.create({ data: { eventId, userId } });
      const updated = await tx.event.findUnique({ where: { id: eventId } });
      return { success: true, message: 'You are signed up', event: updated };
    });
  }

  async cancelRsvp(eventId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const deleted = await tx.eventRsvp.deleteMany({
        where: { eventId, userId },
      });
      if (deleted.count === 0) {
        return { success: true, message: 'You were not signed up' };
      }
      await tx.event.updateMany({
        where: { id: eventId, currentRsvp: { gt: 0 } },
        data: { currentRsvp: { decrement: 1 } },
      });
      return { success: true, message: 'Your sign-up is cancelled' };
    });
  }
}
