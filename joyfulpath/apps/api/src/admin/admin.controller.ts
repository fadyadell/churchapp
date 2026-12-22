import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IsIn, IsString, IsNotEmpty } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

class ApprovalDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @IsIn(['approve', 'reject'])
  action!: 'approve' | 'reject';
}

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'priest')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  /** Self-registered accounts waiting for approval. */
  @Get('approvals')
  async pending() {
    const users = await this.prisma.user.findMany({
      where: { accountStatus: 'pending', deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        displayName: true,
        role: true,
        createdAt: true,
      },
    });
    return { users };
  }

  @Post('approvals')
  @HttpCode(200)
  async decide(@Body() dto: ApprovalDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
    });
    if (!user) throw new NotFoundException('User not found');
    if (user.accountStatus !== 'pending') {
      throw new BadRequestException('This account is not waiting for approval');
    }
    const updated = await this.prisma.user.update({
      where: { id: dto.userId },
      data:
        dto.action === 'approve'
          ? { accountStatus: 'active', isActive: true }
          : { accountStatus: 'rejected', isActive: false },
      select: { id: true, accountStatus: true },
    });
    return { success: true, user: updated };
  }
}
