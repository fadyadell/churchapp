import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { FamiliesService } from './families.service';

@Controller('families')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'priest')
export class FamiliesController {
  constructor(private readonly families: FamiliesService) {}

  @Get()
  findAll(@Query('search') search?: string) {
    return this.families.findAll(search);
  }
}
