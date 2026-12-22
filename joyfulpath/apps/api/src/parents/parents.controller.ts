import { Controller, Get, Query, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { ParentsService } from './parents.service';

type Req = { user: { userId: string; role: string } };

@Controller('parent')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('parent', 'admin', 'priest', 'instructor')
export class ParentsController {
  constructor(private readonly parents: ParentsService) {}

  @Roles('parent')
  @Get('children')
  children(@Request() req: Req) {
    return this.parents.children(req.user);
  }

  @Get('attendance')
  attendance(@Query('child') child: string, @Request() req: Req) {
    return this.parents.attendance(child, req.user);
  }

  @Get('reports')
  reports(@Query('child') child: string, @Request() req: Req) {
    return this.parents.reports(child, req.user);
  }
}
