import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Request,
  UseGuards,
  Query,
  HttpCode,
  BadRequestException,
} from '@nestjs/common';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('events')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Roles('admin', 'instructor', 'priest')
  @Post()
  create(
    @Request()
    req: { user: { userId: string; role: string; familyId?: string } },
    @Body() createEventDto: CreateEventDto,
  ) {
    return this.eventsService.create(
      createEventDto,
      req.user.userId,
      req.user.role,
    );
  }

  @Get()
  findAll(
    @Request()
    req: {
      user: { userId: string; role: string; familyId?: string };
    },
    @Query('all') all?: string,
  ) {
    return this.eventsService.findAll(req.user.role, all === 'true');
  }

  /** The signed-in user's sign-ups. (A userId query parameter is ignored: you only see your own.) */
  @Get('rsvp')
  myRsvps(@Request() req: { user: { userId: string } }) {
    return this.eventsService.myRsvps(req.user.userId);
  }

  @Post('rsvp')
  @HttpCode(200)
  rsvpByBody(
    @Request() req: { user: { userId: string } },
    @Body() body: { eventId?: string; action?: string },
  ) {
    if (!body?.eventId) throw new BadRequestException('eventId is required');
    return body.action === 'cancel'
      ? this.eventsService.cancelRsvp(body.eventId, req.user.userId)
      : this.eventsService.rsvp(body.eventId, req.user.userId);
  }

  @Roles('admin', 'instructor', 'priest')
  @Patch(':id')
  update(
    @Request()
    req: { user: { userId: string; role: string; familyId?: string } },
    @Param('id') id: string,
    @Body() updateEventDto: any,
  ) {
    return this.eventsService.update(id, updateEventDto, req.user.role);
  }

  @Roles('admin', 'instructor', 'priest')
  @Delete(':id')
  remove(
    @Request()
    req: { user: { userId: string; role: string; familyId?: string } },
    @Param('id') id: string,
  ) {
    return this.eventsService.remove(id, req.user.role);
  }

  @Post(':id/rsvp')
  @HttpCode(200)
  rsvp(
    @Request()
    req: { user: { userId: string; role: string; familyId?: string } },
    @Param('id') id: string,
  ) {
    return this.eventsService.rsvp(id, req.user.userId);
  }

  @Delete(':id/rsvp')
  cancel(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
  ) {
    return this.eventsService.cancelRsvp(id, req.user.userId);
  }
}
