import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  BadRequestException,
  Param,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ReadingPlansService } from './reading-plans.service';
import { UpdateProgressDto } from './dto/update-progress.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('reading-plans')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReadingPlansController {
  constructor(private readonly readingPlansService: ReadingPlansService) {}

  @Get()
  list() {
    return this.readingPlansService.list();
  }

  @Roles('admin', 'priest')
  @Post()
  create(
    @Body()
    body: {
      title?: string;
      description?: string;
      durationDays?: number;
      content?: unknown;
    },
  ) {
    const title = body?.title?.trim();
    const durationDays = Number(body?.durationDays);
    if (!title) throw new BadRequestException('title is required');
    if (
      !Number.isInteger(durationDays) ||
      durationDays < 1 ||
      durationDays > 366
    ) {
      throw new BadRequestException('durationDays must be between 1 and 366');
    }
    return this.readingPlansService.create({
      title,
      description: body.description?.trim() || null,
      durationDays,
      content: body.content === undefined ? '[]' : JSON.stringify(body.content),
    });
  }

  @Roles('admin', 'priest')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.readingPlansService.remove(id);
  }

  @Get('active')
  getActivePlan() {
    return this.readingPlansService.getActivePlan();
  }

  @Get(':id/progress')
  getProgress(
    @Request()
    req: { user: { userId: string; role: string; familyId?: string } },
    @Param('id') id: string,
  ) {
    return this.readingPlansService.getProgress(id, req.user.userId);
  }

  // Anyone records their own reading progress (it is saved against the signed-in user).
  @Post(':id/progress')
  updateProgress(
    @Request()
    req: { user: { userId: string; role: string; familyId?: string } },
    @Param('id') id: string,
    @Body() updateProgressDto: UpdateProgressDto,
  ) {
    return this.readingPlansService.updateProgress(
      id,
      updateProgressDto,
      req.user.userId,
    );
  }
}
