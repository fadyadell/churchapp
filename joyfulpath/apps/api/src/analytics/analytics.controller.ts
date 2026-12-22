import {
  Controller,
  Get,
  Param,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { PrismaService } from '../prisma/prisma.service';
import { supervision } from '../mobile/mobile-views';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AnalyticsController {
  constructor(
    private readonly analyticsService: AnalyticsService,
    private readonly prisma: PrismaService,
  ) {}

  /** Figures per class and per instructor for supervisors. */
  @Roles('admin', 'priest')
  @Get('supervision')
  supervision() {
    return supervision(this.prisma);
  }

  @Roles('admin', 'priest', 'instructor')
  @Get()
  getOverview(
    @Request() req: { user: { userId: string; role: string } },
    @Query('classId') classId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.analyticsService.getOverview(req.user.userId, req.user.role, {
      classId,
      startDate,
      endDate,
    });
  }

  @Get('class/:classId/overview')
  getClassOverview(
    @Request()
    req: { user: { userId: string; role: string; familyId?: string } },
    @Param('classId') classId: string,
  ) {
    return this.analyticsService.getClassOverview(
      classId,
      req.user.userId,
      req.user.role,
    );
  }

  @Get('dashboard')
  getGlobalDashboard(
    @Request()
    req: {
      user: { userId: string; role: string; familyId?: string };
    },
  ) {
    return this.analyticsService.getGlobalDashboard(req.user.role);
  }

  @Get('student/:studentId')
  getStudentAnalytics(
    @Request()
    req: { user: { userId: string; role: string; familyId?: string } },
    @Param('studentId') studentId: string,
  ) {
    return this.analyticsService.getStudentAnalytics(
      studentId,
      req.user.userId,
      req.user.role,
    );
  }
}
