import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MeService } from './me.service';

type Req = { user: { userId: string; role: string } };

/** The signed-in user's own progress: XP, level, challenges, badges and journey. */
@Controller('me')
@UseGuards(JwtAuthGuard)
export class MeController {
  constructor(private readonly me: MeService) {}

  @Get('summary')
  summary(@Request() req: Req) {
    return this.me.summary(req.user.userId);
  }

  @Get('activities')
  activities(@Request() req: Req) {
    return this.me.activities(req.user.userId, 50);
  }

  @Get('challenges')
  challenges(@Request() req: Req) {
    return this.me.challenges(req.user.userId);
  }

  @Post('challenges/:id/claim')
  @HttpCode(200)
  claim(@Request() req: Req, @Param('id') id: string) {
    return this.me.claimChallenge(req.user.userId, id);
  }

  @Get('badges')
  badges(@Request() req: Req) {
    return this.me.badges(req.user.userId);
  }

  @Get('journey')
  journey(@Request() req: Req) {
    return this.me.journey(req.user.userId);
  }

  @Post('verses')
  addVerse(
    @Request() req: Req,
    @Body() body: { reference?: string; text?: string },
  ) {
    return this.me.addVerse(req.user.userId, body);
  }

  @Patch('verses/:id')
  updateVerse(
    @Request() req: Req,
    @Param('id') id: string,
    @Body() body: { isMastered?: boolean },
  ) {
    return this.me.updateVerse(req.user.userId, id, body);
  }

  @Delete('verses/:id')
  removeVerse(@Request() req: Req, @Param('id') id: string) {
    return this.me.removeVerse(req.user.userId, id);
  }
}
