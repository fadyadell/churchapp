import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { familiesOverview } from '../mobile/mobile-views';

@Controller('priests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PriestsController {
  constructor(private readonly prisma: PrismaService) {}

  /** Every family with its parents and children (and each child's classes). */
  @Roles('admin', 'priest')
  @Get('families')
  families(@Query('search') search?: string) {
    return familiesOverview(this.prisma, search);
  }
}
