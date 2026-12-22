import { Module } from '@nestjs/common';
import { GamificationModule } from '../gamification/gamification.module';
import { MeController } from './me.controller';
import { MeService } from './me.service';

@Module({
  imports: [GamificationModule],
  controllers: [MeController],
  providers: [MeService],
})
export class MeModule {}
