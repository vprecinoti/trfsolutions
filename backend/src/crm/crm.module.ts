import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from '../prisma/prisma.module';
import { CrmResendClient } from './crm-resend.client';
import { OptoutController } from './optout.controller';
import { ResendWebhookController } from './resend-webhook.controller';
import { OptoutService } from './optout.service';
import { CrmSyncService } from './crm-sync.service';
import { CrmSyncJob } from './crm-sync.job';
import { AniversarioJob } from './aniversario.job';

@Module({
  imports: [PrismaModule, JwtModule.register({}), ScheduleModule.forRoot()],
  controllers: [OptoutController, ResendWebhookController],
  providers: [
    CrmResendClient,
    OptoutService,
    CrmSyncService,
    CrmSyncJob,
    AniversarioJob,
  ],
  exports: [OptoutService, CrmResendClient, CrmSyncService],
})
export class CrmModule {}
